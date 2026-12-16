const mongoose = require('mongoose');
const { client: redisClient } = require('../config/redis');
const { getProducer } = require('../config/kafka');

const getHealth = async (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'up' : 'down';

  let redisStatus = 'down';
  try {
    await redisClient.ping();
    redisStatus = 'up';
  } catch {
    redisStatus = 'down';
  }

  let kafkaStatus = 'down';
  try {
    const producer = await getProducer();
    kafkaStatus = producer ? 'up' : 'down';
  } catch {
    kafkaStatus = 'down';
  }

  const healthy = dbStatus === 'up';

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      database: dbStatus,
      redis:    redisStatus,
      kafka:    kafkaStatus,
    },
  });
};

module.exports = { getHealth };
