const User = require('../models/User');
const AppError = require('../utils/AppError');

const listUsers = async (filters, tenant) => {
  const query = { tenantId: tenant._id };

  if (filters.role)     query.role = filters.role;
  if (filters.isActive !== undefined) query.isActive = filters.isActive === 'true';

  const page  = Math.max(parseInt(filters.page, 10) || 1, 1);
  const limit = Math.min(parseInt(filters.limit, 10) || 20, 100);
  const skip  = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  return { users, total, page, limit };
};

const getUserById = async (id, tenant) => {
  const user = await User.findOne({ _id: id, tenantId: tenant._id }).select('-password');
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const updateUser = async (id, data, tenant) => {
  // prevent password changes through this service
  delete data.password;

  const user = await User.findOneAndUpdate(
    { _id: id, tenantId: tenant._id },
    data,
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

const changeRole = async (id, role, tenant) => {
  return updateUser(id, { role }, tenant);
};

const deactivateUser = async (id, requestingUserId, tenant) => {
  if (id === requestingUserId) {
    throw new AppError('You cannot deactivate your own account', 400);
  }
  return updateUser(id, { isActive: false }, tenant);
};

const activateUser = async (id, tenant) => {
  return updateUser(id, { isActive: true }, tenant);
};

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  changeRole,
  deactivateUser,
  activateUser,
};
