const router = require('express').Router();
const { register, login, refresh, logout, logoutAll, me } = require('../controllers/auth.controller');
const tenantContext = require('../middleware/tenantContext');
const authenticate = require('../middleware/auth');
const loginRateLimit = require('../middleware/loginRateLimit');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema, refreshSchema } = require('../validators/auth.schema');

// All auth routes need a tenant context
router.use(tenantContext);

router.post('/register', validate(registerSchema), register);
router.post('/login', loginRateLimit, validate(loginSchema), login);
router.post('/refresh', validate(refreshSchema), refresh);
router.post('/logout', validate(refreshSchema), logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/me', authenticate, me);

module.exports = router;
