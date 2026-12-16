const authService = require('../services/auth.service');

// POST /api/v1/auth/register  — creates a new company (tenant) and its first admin
const registerCompany = async (req, res, next) => {
  try {
    const { tenant, user } = await authService.registerCompany(req.body);
    res.status(201).json({ status: 'success', data: { tenant, user } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/users  — adds a user to an existing tenant (admin-protected)
const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body, req.tenant);
    res.status(201).json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body, req.tenant);
    res.json({ status: 'success', data: { user, accessToken, refreshToken } });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { accessToken, refreshToken } = await authService.refresh(req.body.refreshToken);
    res.json({ status: 'success', data: { accessToken, refreshToken } });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.body.refreshToken);
    res.json({ status: 'success', message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

const logoutAll = async (req, res, next) => {
  try {
    await authService.logoutAll(req.user.id);
    res.json({ status: 'success', message: 'Logged out from all devices' });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id, req.user.tenantId);
    res.json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
};

module.exports = { registerCompany, register, login, refresh, logout, logoutAll, me };
