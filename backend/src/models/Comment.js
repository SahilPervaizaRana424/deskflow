const mongoose = require('mongoose');
const tenantPlugin = require('../plugins/tenantPlugin');

const commentSchema = new mongoose.Schema(
  {
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
    },
    // internal notes are only visible to agents and admins
    isInternal: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

commentSchema.index({ tenantId: 1, ticketId: 1 });

commentSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Comment', commentSchema);
