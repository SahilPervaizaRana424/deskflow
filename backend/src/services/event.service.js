const { getProducer } = require('../config/kafka');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');
const { nodeEnv } = require('../config/env');

// Skip Kafka entirely in test environments to avoid connection delays
const SKIP_KAFKA = nodeEnv === 'test';

// Topic constants — consumers subscribe to these same names
const TOPICS = {
  TICKET_CREATED:        'ticket.created',
  TICKET_UPDATED:        'ticket.updated',
  TICKET_STATUS_CHANGED: 'ticket.status_changed',
  TICKET_ASSIGNED:       'ticket.assigned',
  TICKET_DELETED:        'ticket.deleted',
  COMMENT_ADDED:         'comment.added',
};

/*
  publish(topic, payload)
  Sends one message to Kafka. If Kafka is unavailable the error is logged
  and swallowed — it must never break the HTTP response.
*/
const publish = async (topic, payload) => {
  if (SKIP_KAFKA) return; // No-op in test environments
  const producer = await getProducer();
  if (!producer) return; // Kafka offline — skip silently

  const message = {
    eventId:   uuidv4(),
    topic,
    timestamp: new Date().toISOString(),
    ...payload,
  };

  try {
    await producer.send({
      topic,
      messages: [
        {
          key:   String(payload.tenantId || 'global'),
          value: JSON.stringify(message),
        },
      ],
    });
    logger.debug('Event published', { topic, eventId: message.eventId });
  } catch (err) {
    logger.error('Failed to publish event', { topic, error: err.message });
  }
};

module.exports = { publish, TOPICS };
