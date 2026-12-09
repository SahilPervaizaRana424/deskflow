const Tenant = require('../models/Tenant');
const AppError = require('../utils/AppError');

/*
  Resolves tenant from:
  1. X-Tenant-Slug header  (API clients)
  2. Subdomain             (e.g. acme.deskflow.io)

  Attaches req.tenant for downstream use.
*/
const tenantContext = async (req, res, next) => {
  try {
    let slug = req.headers['x-tenant-slug'];

    if (!slug) {
      const host = req.hostname || '';
      const parts = host.split('.');
      if (parts.length > 2) {
        slug = parts[0];
      }
    }

    if (!slug) {
      return next(new AppError('Tenant identifier is required', 400));
    }

    const tenant = await Tenant.findOne({ slug, isActive: true }).lean();

    if (!tenant) {
      return next(new AppError('Tenant not found or inactive', 404));
    }

    req.tenant = tenant;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = tenantContext;
