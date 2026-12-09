const router = require('express').Router();
const authenticate  = require('../middleware/auth');
const authorize     = require('../middleware/rbac');
const tenantContext = require('../middleware/tenantContext');
const validate      = require('../middleware/validate');
const { updateUserSchema, changeRoleSchema } = require('../validators/user.schema');
const {
  listUsers,
  getUser,
  updateUser,
  changeRole,
  deactivateUser,
  activateUser,
} = require('../controllers/user.controller');

router.use(tenantContext, authenticate);

// any authenticated user can view the user list and profiles
router.get('/',    listUsers);
router.get('/:id', getUser);

// only admins can mutate user records
router.patch('/:id',            authorize('admin'), validate(updateUserSchema), updateUser);
router.patch('/:id/role',       authorize('admin'), validate(changeRoleSchema), changeRole);
router.patch('/:id/deactivate', authorize('admin'), deactivateUser);
router.patch('/:id/activate',   authorize('admin'), activateUser);

module.exports = router;
