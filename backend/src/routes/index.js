const router = require('express').Router();
const authenticate = require('../middleware/auth');
const authorize    = require('../middleware/rbac');

router.use('/health',  require('./health.routes'));
router.use('/plans',   require('./plans.routes'));
router.use('/auth',    require('./auth.routes'));
router.use('/tenants', authenticate, authorize('admin'), require('./tenant.routes'));
router.use('/tickets', require('./ticket.routes'));
router.use('/tickets/:ticketId/comments', require('./comment.routes'));
router.use('/users',   require('./user.routes'));
router.use('/stats',   require('./stats.routes'));
router.use('/audit',   require('./audit.routes'));

module.exports = router;
