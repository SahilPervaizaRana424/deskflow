const router = require('express').Router();
const {
  createTenant,
  listTenants,
  getTenant,
  updateTenant,
  deactivateTenant,
} = require('../controllers/tenant.controller');

// Super-admin only routes (auth guard added in Phase 3)
router.post('/', createTenant);
router.get('/', listTenants);
router.get('/:id', getTenant);
router.patch('/:id', updateTenant);
router.delete('/:id', deactivateTenant);

module.exports = router;
