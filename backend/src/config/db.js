const mongoose = require('mongoose');
const { mongo } = require('./env');
const logger = require('../utils/logger');

const connect = async () => {
  try {
    await mongoose.connect(mongo.uri, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info('MongoDB connected');
  } catch (err) {
    logger.error('MongoDB connection failed', { error: err.message });
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected');
});

module.exports = { connect };
