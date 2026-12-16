const { isProd } = require('../config/env');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  // Convert Mongoose CastError (invalid ObjectId) to a 400
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    return res.status(400).json({ status: 'error', message: 'Invalid resource ID' });
  }

  // Convert Mongoose duplicate key error to 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ status: 'error', message: `Duplicate value for ${field}` });
  }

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
