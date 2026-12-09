const { Kafka, logLevel } = require('kafkajs');
const { kafka: kafkaConfig, isProd } = require('./env');
const logger = require('../utils/logger');

const kafka = new Kafka({
  clientId: kafkaConfig.clientId,
  brokers: kafkaConfig.brokers,
  logLevel: isProd ? logLevel.WARN : logLevel.ERROR,
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

let producer = null;

const getProducer = async () => {
  if (producer) return producer;

  producer = kafka.producer();

  producer.on('producer.disconnect', () => {
    logger.warn('Kafka producer disconnected');
    producer = null;
  });

  try {
    await producer.connect();
    logger.info('Kafka producer connected');
  } catch (err) {
    logger.warn('Kafka producer unavailable — events will be skipped', {
      error: err.message,
    });
    producer = null;
  }

  return producer;
};

const createConsumer = (groupId) => kafka.consumer({ groupId });

module.exports = { getProducer, createConsumer };
