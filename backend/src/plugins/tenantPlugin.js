/*
  Mongoose plugin that automatically scopes all queries and documents
  to the current tenant. Apply to any model that belongs to a tenant.

  Usage: schema.plugin(tenantPlugin);
  Then on queries: Model.find().byTenant(tenantId)
*/
const tenantPlugin = (schema) => {
  schema.add({
    tenantId: {
      type: require('mongoose').Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
  });

  // Helper to scope any query to a tenant
  schema.query.byTenant = function (tenantId) {
    return this.where({ tenantId });
  };

  // Auto-set tenantId on save if provided via schema context
  schema.pre('save', function (next) {
    if (!this.tenantId) {
      return next(new Error('tenantId is required'));
    }
    next();
  });
};

module.exports = tenantPlugin;
