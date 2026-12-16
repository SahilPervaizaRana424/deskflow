/*
  Notification consumer — runs as a separate process: `npm run consumer:notification`
  Subscribes to ticket events and sends notifications (email/push).
  Stubbed — replace the notify() calls with a real email/push provider.
*/
require('../src/config/env');
const { connect: connectDB }  = require('../src/config/db');
const { createConsumer }      = require('../src/config/kafka');
const ProcessedEvent          = require('../src/models/ProcessedEvent');
const User                    = require('../src/models/User');
const logger                  = require('../src/utils/logger');
const { kafka: kafkaConfig }  = require('../src/config/env');

const TOPICS = [
  'ticket.created',
  'ticket.assigned',
  'ticket.status_changed',
  'comment.added',
];

// stub — replace with nodemailer / SendGrid / FCM / etc.
const notify = async ({ to, subject, body }) => {
  logger.info('Notification (stub)', { to, subject, body });
};

const handlers = {
  'ticket.created': async (event) => {
    await notify({
      to:      event.tenantId,
      subject: 'New ticket created',
      body:    `Ticket "${event.title}" was created.`,
    });
  },

  'ticket.assigned': async (event) => {
    if (!event.assignedTo) return;
    const agent = await User.findById(event.assignedTo).select('email name').lean();
    if (!agent) return;
    await notify({
      to:      agent.email,
      subject: 'You have been assigned a ticket',
      body:    `Ticket ${event.ticketId} has been assigned to you.`,
    });
  },

  'ticket.status_changed': async (event) => {
    await notify({
      to:      event.tenantId,
      subject: `Ticket status changed to ${event.to}`,
      body:    `Ticket ${event.ticketId} moved from ${event.from} → ${event.to}.`,
    });
  },

  'comment.added': async (event) => {
    if (event.isInternal) return; // don't notify users about internal notes
    await notify({
      to:      event.tenantId,
      subject: 'New comment on your ticket',
      body:    `A new reply was added to ticket ${event.ticketId}.`,
    });
  },
};

const run = async () => {
  await connectDB();

  const consumer = createConsumer(`${kafkaConfig.groupId}-notification`);
  await consumer.connect();
  await consumer.subscribe({ topics: TOPICS, fromBeginning: false });

  logger.info('Notification consumer started', { topics: TOPICS });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      let event;
      try {
        event = JSON.parse(message.value.toString());
      } catch {
        logger.warn('Notification consumer: failed to parse message', { topic });
        return;
      }

      const { eventId } = event;
      if (!eventId) return;

      const alreadyProcessed = await ProcessedEvent.exists({ eventId: `notif:${eventId}` });
      if (alreadyProcessed) return;

      try {
        await handlers[topic]?.(event);
        await ProcessedEvent.create({ eventId: `notif:${eventId}`, topic });
      } catch (err) {
        logger.error('Notification handler failed', { topic, error: err.message });
      }
    },
  });
};

run().catch((err) => {
  logger.error('Notification consumer fatal error', { error: err.message });
  process.exit(1);
});
