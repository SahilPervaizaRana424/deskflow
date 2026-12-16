const Redis = require('ioredis');
const { redis: redisConfig } = require('./env');
const logger = require('../utils/logger');

const client = new Redis({
  host: redisConfig.host,
  port: redisConfig.port,
  password: redisConfig.password,
  lazyConnect: true,
  retryStrategy: (times) => Math.min(times * 100, 3000),
});

client.on('connect', () => logger.info('Redis connected'));
client.on('error', (err) => logger.error('Redis error', { error: err.message }));

const connect = async () => {
  try {
    await client.connect();
  } catch (err) {
    logger.warn('Redis unavailable, caching disabled', { error: err.message });
  }
};

module.exports = { client, connect };
