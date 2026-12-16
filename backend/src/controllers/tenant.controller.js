const tenantService = require('../services/tenant.service');

const createTenant = async (req, res, next) => {
  try {
    const tenant = await tenantService.createTenant(req.body);
    res.status(201).json({ status: 'success', data: { tenant } });
  } catch (err) {
    next(err);
  }
};

const listTenants = async (req, res, next) => {
  try {
    const tenants = await tenantService.listTenants();
    res.json({ status: 'success', data: { tenants } });
  } catch (err) {
    next(err);
  }
};

const getTenant = async (req, res, next) => {
  try {
    const tenant = await tenantService.getTenantById(req.params.id);
    res.json({ status: 'success', data: { tenant } });
  } catch (err) {
    next(err);
  }
};

const updateTenant = async (req, res, next) => {
  try {
    const tenant = await tenantService.updateTenant(req.params.id, req.body);
    res.json({ status: 'success', data: { tenant } });
  } catch (err) {
    next(err);
  }
};

const deactivateTenant = async (req, res, next) => {
  try {
    const tenant = await tenantService.deactivateTenant(req.params.id);
    res.json({ status: 'success', data: { tenant } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTenant,
  listTenants,
  getTenant,
  updateTenant,
  deactivateTenant,
};
