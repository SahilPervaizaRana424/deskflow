const router = require('express').Router();
const {
  registerCompany,
  register,
  login,
  refresh,
  logout,
  logoutAll,
  me,
} = require('../controllers/auth.controller');
const tenantContext = require('../middleware/tenantContext');
const authenticate  = require('../middleware/auth');
const authorize     = require('../middleware/rbac');
const loginRateLimit = require('../middleware/loginRateLimit');
const validate = require('../middleware/validate');
const {
  registerCompanySchema,
  registerSchema,
  loginSchema,
  refreshSchema,
} = require('../validators/auth.schema');

// Company registration — no existing tenant required (creates one)
router.post('/register', validate(registerCompanySchema), registerCompany);

// All routes below need a tenant context resolved from X-Tenant-Slug / subdomain
router.post('/login',    tenantContext, loginRateLimit, validate(loginSchema), login);
router.post('/refresh',  validate(refreshSchema), refresh);
router.post('/logout',   validate(refreshSchema), logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/me', tenantContext, authenticate, me);

// Admin-protected: add agents / customers to an existing tenant
router.post('/users', tenantContext, authenticate, authorize('admin'), validate(registerSchema), register);

module.exports = router;
