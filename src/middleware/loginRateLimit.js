const rateLimit = require('express-rate-limit');
const { rateLimit: rateLimitConfig, nodeEnv } = require('../config/env');

// Disable rate limiting in test mode to prevent test flakiness
if (nodeEnv === 'test') {
  module.exports = (_req, _res, next) => next();
} else {
  module.exports = rateLimit({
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
}
