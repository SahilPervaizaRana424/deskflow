/*
  Audit consumer — runs as a separate process: `npm run consumer:audit`
  Subscribes to all ticket.* and comment.* events and writes an AuditLog entry.
  Uses ProcessedEvent for idempotency so duplicate deliveries don't create duplicate logs.
*/
require('../src/config/env');
const { connect: connectDB }   = require('../src/config/db');
const { createConsumer }       = require('../src/config/kafka');
const AuditLog                 = require('../src/models/AuditLog');
const ProcessedEvent           = require('../src/models/ProcessedEvent');
const logger                   = require('../src/utils/logger');
const { kafka: kafkaConfig }   = require('../src/config/env');

const TOPICS = [
  'ticket.created',
  'ticket.updated',
  'ticket.status_changed',
  'ticket.assigned',
  'ticket.deleted',
  'comment.added',
];

const ACTION_MAP = {
  'ticket.created':        { action: 'created',        resourceType: 'ticket' },
  'ticket.updated':        { action: 'updated',        resourceType: 'ticket' },
  'ticket.status_changed': { action: 'status_changed', resourceType: 'ticket' },
  'ticket.assigned':       { action: 'assigned',       resourceType: 'ticket' },
  'ticket.deleted':        { action: 'deleted',        resourceType: 'ticket' },
  'comment.added':         { action: 'comment_added',  resourceType: 'comment' },
};

const run = async () => {
  await connectDB();

  const consumer = createConsumer(`${kafkaConfig.groupId}-audit`);
  await consumer.connect();
  await consumer.subscribe({ topics: TOPICS, fromBeginning: false });

  logger.info('Audit consumer started', { topics: TOPICS });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      let event;
      try {
        event = JSON.parse(message.value.toString());
      } catch {
        logger.warn('Audit consumer: failed to parse message', { topic });
        return;
      }

      const { eventId } = event;
      if (!eventId) return;

      // idempotency check
      const alreadyProcessed = await ProcessedEvent.exists({ eventId });
      if (alreadyProcessed) {
        logger.debug('Audit consumer: duplicate event skipped', { eventId });
        return;
      }

      const meta = ACTION_MAP[topic];
      if (!meta) return;

      const resourceId = event.ticketId || event.commentId;

      await AuditLog.create({
        tenantId:     event.tenantId,
        actor:        event.actorId || null,
        action:       meta.action,
        resourceType: meta.resourceType,
        resourceId,
        changes:      event.changes || null,
        eventId,
      });

      await ProcessedEvent.create({ eventId, topic });

      logger.debug('Audit log written', { action: meta.action, resourceId, eventId });
    },
  });
};

run().catch((err) => {
  logger.error('Audit consumer fatal error', { error: err.message });
  process.exit(1);
});
