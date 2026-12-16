const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const RefreshToken = require('../models/RefreshToken');
const AppError = require('../utils/AppError');
const { jwt: jwtConfig } = require('../config/env');

const signAccessToken = (payload) =>
  jwt.sign(payload, jwtConfig.accessSecret, { expiresIn: jwtConfig.accessExpiresIn });

const signRefreshToken = () => uuidv4();

const parseDuration = (str) => {
  const unit = str.slice(-1);
  const value = parseInt(str, 10);
  const map = { s: 1, m: 60, h: 3600, d: 86400 };
  return (map[unit] || 86400) * value * 1000;
};

// Create a company (tenant) and its first admin atomically.
const registerCompany = async ({ companyName, companySlug, name, email, password }) => {
  const existing = await Tenant.findOne({ slug: companySlug });
  if (existing) throw new AppError('Company slug already taken', 409);

  let tenant, user;

  const doWithoutTransaction = async () => {
    tenant = await Tenant.create({ name: companyName, slug: companySlug });
    const emailExists = await User.findOne({ tenantId: tenant._id, email });
    if (emailExists) {
      await Tenant.deleteOne({ _id: tenant._id });
      throw new AppError('Email already registered', 409);
    }
    user = await User.create({ name, email, password, role: 'admin', tenantId: tenant._id });
  };

  let session = null;
  try {
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      [tenant] = await Tenant.create([{ name: companyName, slug: companySlug }], { session });

      const emailExists = await User.findOne({ tenantId: tenant._id, email }).session(session);
      if (emailExists) throw new AppError('Email already registered', 409);

      [user] = await User.create(
        [{ name, email, password, role: 'admin', tenantId: tenant._id }],
        { session }
      );
    });
  } catch (err) {
    // Fallback: standalone MongoDB (dev/test) does not support transactions
    if (err.code === 20 || (err.message && err.message.includes('replica set'))) {
      if (session) await session.endSession();
      session = null;
      await doWithoutTransaction();
    } else {
      throw err;
    }
  } finally {
    if (session) await session.endSession();
  }

  user.password = undefined;
  return { tenant, user };
};

// Add a user to an existing tenant (admin-only workflow).
const register = async ({ name, email, password, role = 'customer' }, tenant) => {
  const existing = await User.findOne({ tenantId: tenant._id, email });
  if (existing) throw new AppError('Email already registered', 409);

  const user = await User.create({ name, email, password, role, tenantId: tenant._id });
  user.password = undefined;
  return user;
};

const login = async ({ email, password }, tenant) => {
  const user = await User.findOne({ tenantId: tenant._id, email, isActive: true }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const payload = { sub: user._id, tenantId: tenant._id, role: user.role };
  const accessToken = signAccessToken(payload);
  const rawRefresh = signRefreshToken();

  await RefreshToken.create({
    token: rawRefresh,
    userId: user._id,
    tenantId: tenant._id,
    expiresAt: new Date(Date.now() + parseDuration(jwtConfig.refreshExpiresIn)),
  });

  user.password = undefined;
  return { user, accessToken, refreshToken: rawRefresh };
};

// Rotate: invalidate the used token and issue a fresh pair.
const refresh = async (rawRefreshToken) => {
  const stored = await RefreshToken.findOne({ token: rawRefreshToken });
  if (!stored || stored.expiresAt < new Date()) {
    // If token already deleted (reuse attempt) this also hits here — safe to reject
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await User.findById(stored.userId);
  if (!user || !user.isActive) throw new AppError('User not found or inactive', 401);

  const payload = { sub: user._id, tenantId: stored.tenantId, role: user.role };
  const accessToken = signAccessToken(payload);
  const newRefresh = signRefreshToken();

  // Rotate: delete old, insert new atomically-ish (best effort; unique index prevents reuse)
  await RefreshToken.deleteOne({ _id: stored._id });
  await RefreshToken.create({
    token: newRefresh,
    userId: user._id,
    tenantId: stored.tenantId,
    expiresAt: new Date(Date.now() + parseDuration(jwtConfig.refreshExpiresIn)),
  });

  return { accessToken, refreshToken: newRefresh };
};

const logout = async (rawRefreshToken) => {
  await RefreshToken.deleteOne({ token: rawRefreshToken });
};

const logoutAll = async (userId) => {
  await RefreshToken.deleteMany({ userId });
};

// Fetch the full user record for the authenticated identity.
const getMe = async (userId, tenantId) => {
  const user = await User.findOne({ _id: userId, tenantId }).select('-password');
  if (!user) throw new AppError('User not found', 404);
  return user;
};

module.exports = { registerCompany, register, login, refresh, logout, logoutAll, getMe };
