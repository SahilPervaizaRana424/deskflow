const AuditLog = require('../models/AuditLog');

const listAuditLogs = async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { resourceType, resourceId, page = 1, limit = 50 } = req.query;

    const filter = { tenantId };
    if (resourceType) filter.resourceType = resourceType;
    if (resourceId)   filter.resourceId   = resourceId;

    const skip = (Math.max(parseInt(page, 10), 1) - 1) * Math.min(parseInt(limit, 10), 100);

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actor', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Math.min(parseInt(limit, 10), 100)),
      AuditLog.countDocuments(filter),
    ]);

    res.json({ status: 'success', data: { logs, total } });
  } catch (err) {
    next(err);
  }
};

module.exports = { listAuditLogs };
