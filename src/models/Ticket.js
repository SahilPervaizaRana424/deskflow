const mongoose = require('mongoose');
const tenantPlugin = require('../plugins/tenantPlugin');
const { STATUSES } = require('../utils/statusFlow');

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    tags: [{ type: String, trim: true }],
    resolvedAt: { type: Date, default: null },
    closedAt:   { type: Date, default: null },
  },
  { timestamps: true }
);

ticketSchema.index({ tenantId: 1, status: 1 });
ticketSchema.index({ tenantId: 1, assignedTo: 1 });
ticketSchema.index({ tenantId: 1, createdBy: 1 });

ticketSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Ticket', ticketSchema);
