const rateLimit = require('express-rate-limit');
const { rateLimit: rateLimitConfig } = require('../config/env');

const loginRateLimit = rateLimit({
  windowMs: rateLimitConfig.windowMs,
  max: rateLimitConfig.max,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.headers['x-tenant-slug'] || 'default'}`,
  message: {
    status: 'error',
    message: 'Too many login attempts. Please try again later.',
  },
});

module.exports = loginRateLimit;
