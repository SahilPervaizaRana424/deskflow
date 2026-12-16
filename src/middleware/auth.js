const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const { jwt: jwtConfig } = require('../config/env');

const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('No token provided', 401));
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, jwtConfig.accessSecret);
    req.user = {
      id:       String(decoded.sub),
      tenantId: String(decoded.tenantId),
      role:     decoded.role,
    };

    // Verify the token's tenant matches the resolved tenant context (when present).
    // This prevents a user from using a valid token for Tenant A while targeting Tenant B.
    if (req.tenant && req.user.tenantId !== String(req.tenant._id)) {
      return next(new AppError('Token does not match the requested tenant', 403));
    }

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    next(new AppError('Invalid token', 401));
  }
};

module.exports = authenticate;
