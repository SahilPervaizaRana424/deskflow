const router = require('express').Router();
const { getPlans } = require('../controllers/plans.controller');

// Public endpoint — no authentication or tenant context required
router.get('/', getPlans);

module.exports = router;
