const { client } = require('../config/redis');
const logger = require('../utils/logger');
const { cache: cacheConfig } = require('../config/env');

const isAvailable = () => client.status === 'ready';

const get = async (key) => {
  if (!isAvailable()) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    logger.warn('Cache get failed', { key, error: err.message });
    return null;
  }
};

const set = async (key, value, ttl = cacheConfig.ttl) => {
  if (!isAvailable()) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttl);
  } catch (err) {
    logger.warn('Cache set failed', { key, error: err.message });
  }
};

const del = async (key) => {
  if (!isAvailable()) return;
  try {
    await client.del(key);
  } catch (err) {
    logger.warn('Cache del failed', { key, error: err.message });
  }
};

// delete all keys matching a pattern — used to bust a tenant's cache on mutations
const delByPattern = async (pattern) => {
  if (!isAvailable()) return;
  try {
    const keys = await client.keys(pattern);
    if (keys.length) await client.del(...keys);
  } catch (err) {
    logger.warn('Cache delByPattern failed', { pattern, error: err.message });
  }
};

// build a consistent cache key scoped to a tenant
const tenantKey = (tenantId, ...parts) => `t:${tenantId}:${parts.join(':')}`;

module.exports = { get, set, del, delByPattern, tenantKey };
