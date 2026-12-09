const Tenant = require('../models/Tenant');
const AppError = require('../utils/AppError');

const createTenant = async (data) => {
  const existing = await Tenant.findOne({ slug: data.slug });
  if (existing) {
    throw new AppError('A tenant with this slug already exists', 409);
  }
  return Tenant.create(data);
};

const getTenantById = async (id) => {
  const tenant = await Tenant.findById(id);
  if (!tenant) throw new AppError('Tenant not found', 404);
  return tenant;
};

const getTenantBySlug = async (slug) => {
  const tenant = await Tenant.findOne({ slug });
  if (!tenant) throw new AppError('Tenant not found', 404);
  return tenant;
};

const listTenants = async () => {
  return Tenant.find().sort({ createdAt: -1 });
};

const updateTenant = async (id, data) => {
  const tenant = await Tenant.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!tenant) throw new AppError('Tenant not found', 404);
  return tenant;
};

const deactivateTenant = async (id) => {
  return updateTenant(id, { isActive: false });
};

module.exports = {
  createTenant,
  getTenantById,
  getTenantBySlug,
  listTenants,
  updateTenant,
  deactivateTenant,
};
