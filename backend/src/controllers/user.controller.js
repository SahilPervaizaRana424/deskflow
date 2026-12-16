const userService = require('../services/user.service');

const listUsers = async (req, res, next) => {
  try {
    const result = await userService.listUsers(req.query, req.tenant);
    res.json({ status: 'success', data: result });
  } catch (err) { next(err); }
};

const getUser = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id, req.tenant);
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.id, req.body, req.tenant);
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

const changeRole = async (req, res, next) => {
  try {
    const user = await userService.changeRole(req.params.id, req.body.role, req.user.id, req.tenant);
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

const deactivateUser = async (req, res, next) => {
  try {
    const user = await userService.deactivateUser(req.params.id, req.user.id, req.tenant);
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

const activateUser = async (req, res, next) => {
  try {
    const user = await userService.activateUser(req.params.id, req.tenant);
    res.json({ status: 'success', data: { user } });
  } catch (err) { next(err); }
};

module.exports = { listUsers, getUser, updateUser, changeRole, deactivateUser, activateUser };
