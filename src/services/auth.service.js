const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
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

const register = async ({ name, email, password, role = 'user' }, tenant) => {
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

const refresh = async (rawRefreshToken) => {
  const stored = await RefreshToken.findOne({ token: rawRefreshToken });
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await User.findById(stored.userId);
  if (!user || !user.isActive) throw new AppError('User not found or inactive', 401);

  const payload = { sub: user._id, tenantId: stored.tenantId, role: user.role };
  const accessToken = signAccessToken(payload);

  return { accessToken };
};

const logout = async (rawRefreshToken) => {
  await RefreshToken.deleteOne({ token: rawRefreshToken });
};

const logoutAll = async (userId) => {
  await RefreshToken.deleteMany({ userId });
};

module.exports = { register, login, refresh, logout, logoutAll };
