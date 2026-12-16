const router = require('express').Router();
const authenticate    = require('../middleware/auth');
const authorize       = require('../middleware/rbac');
const tenantContext   = require('../middleware/tenantContext');
const cacheMiddleware = require('../middleware/cache');
const { getStats }    = require('../controllers/stats.controller');

router.use(tenantContext, authenticate);

// agents and admins can see stats — cached for 60s since aggregation is expensive
router.get('/', authorize('admin', 'agent'), cacheMiddleware('stats', 60), getStats);

module.exports = router;
