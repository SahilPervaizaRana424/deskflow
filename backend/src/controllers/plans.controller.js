const PLANS = require('../config/plans');

const getPlans = (req, res) => {
  // Allow ISR revalidation at 120 s (Next.js compatible)
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=60');
  res.json({ status: 'success', data: { plans: PLANS } });
};

module.exports = { getPlans };
