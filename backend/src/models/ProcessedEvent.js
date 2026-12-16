const mongoose = require('mongoose');

/*
  Idempotency store for Kafka consumers.
  Before processing a message, check if its eventId is here.
  After processing, insert it. This prevents duplicate side-effects
  if Kafka redelivers a message (at-least-once delivery).
*/
const processedEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
    },
    topic: {
      type: String,
      required: true,
    },
    processedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

// auto-delete after 7 days — no need to keep idempotency keys forever
processedEventSchema.index({ processedAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

module.exports = mongoose.model('ProcessedEvent', processedEventSchema);
