const router = require('express').Router();
const authenticate    = require('../middleware/auth');
const authorize       = require('../middleware/rbac');
const tenantContext   = require('../middleware/tenantContext');
const { listAuditLogs } = require('../controllers/audit.controller');

router.use(tenantContext, authenticate);

// only admins can query the audit trail
router.get('/', authorize('admin'), listAuditLogs);

module.exports = router;
