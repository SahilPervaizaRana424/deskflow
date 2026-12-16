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

  return {
    users,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getUserById = async (id, tenant) => {
  const user = await User.findOne({ _id: id, tenantId: tenant._id }).select('-password');
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const updateUser = async (id, data, tenant) => {
  delete data.password;
  delete data.role;        // role changes must go through changeRole
  delete data.tenantId;    // tenantId is immutable

  const user = await User.findOneAndUpdate(
    { _id: id, tenantId: tenant._id },
    data,
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

const changeRole = async (id, role, requestingUserId, tenant) => {
  // Prevent an admin from changing their own role
  if (String(id) === String(requestingUserId)) {
    throw new AppError('You cannot change your own role', 400);
  }

  // Prevent demoting the last active admin
  if (role !== 'admin') {
    const target = await User.findOne({ _id: id, tenantId: tenant._id });
    if (!target) throw new AppError('User not found', 404);

    if (target.role === 'admin') {
      const adminCount = await User.countDocuments({ tenantId: tenant._id, role: 'admin', isActive: true });
      if (adminCount <= 1) {
        throw new AppError('Cannot demote the last active administrator', 400);
      }
    }
  }

  const user = await User.findOneAndUpdate(
    { _id: id, tenantId: tenant._id },
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

const deactivateUser = async (id, requestingUserId, tenant) => {
  if (String(id) === String(requestingUserId)) {
    throw new AppError('You cannot deactivate your own account', 400);
  }

  // Prevent deactivating the last active admin
  const target = await User.findOne({ _id: id, tenantId: tenant._id });
  if (!target) throw new AppError('User not found', 404);

  if (target.role === 'admin') {
    const adminCount = await User.countDocuments({ tenantId: tenant._id, role: 'admin', isActive: true });
    if (adminCount <= 1) {
      throw new AppError('Cannot deactivate the last active administrator', 400);
    }
  }

  const user = await User.findOneAndUpdate(
    { _id: id, tenantId: tenant._id },
    { isActive: false },
    { new: true }
  ).select('-password');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

const activateUser = async (id, tenant) => {
  const user = await User.findOneAndUpdate(
    { _id: id, tenantId: tenant._id },
    { isActive: true },
    { new: true }
  ).select('-password');

  if (!user) throw new AppError('User not found', 404);
  return user;
};

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  changeRole,
  deactivateUser,
  activateUser,
};
