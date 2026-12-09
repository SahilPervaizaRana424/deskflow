const { isProd } = require('../config/env');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;

  logger.error('Request error', {
    message: err.message,
    statusCode,
    path: req.path,
    method: req.method,
    stack: isProd ? undefined : err.stack,
  });

  res.status(statusCode).json({
    status: 'error',
    message: isOperational ? err.message : 'Something went wrong',
    ...((!isProd && !isOperational) && { stack: err.stack }),
  });
};

module.exports = errorHandler;
