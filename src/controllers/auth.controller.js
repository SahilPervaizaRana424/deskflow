const authService = require('../services/auth.service');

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
    const { accessToken } = await authService.refresh(req.body.refreshToken);
    res.json({ status: 'success', data: { accessToken } });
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

const me = (req, res) => {
  res.json({ status: 'success', data: { user: req.user } });
};

module.exports = { register, login, refresh, logout, logoutAll, me };
