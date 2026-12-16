const Comment = require('../models/Comment');
const { getTicketById } = require('./ticket.service');
const AppError = require('../utils/AppError');
const { publish, TOPICS } = require('./event.service');
const emitter = require('../sockets/emitter');

const addComment = async ({ body, isInternal = false }, ticketId, user, tenant) => {
  // Verifies ticket exists in this tenant AND enforces customer ownership
  await getTicketById(ticketId, user, tenant);

  // Only agents/admins can post internal notes
  if (isInternal && !['admin', 'agent'].includes(user.role)) {
    throw new AppError('Only agents and admins can post internal notes', 403);
  }

  const comment = await Comment.create({
    ticketId,
    author: user.id,
    body,
    isInternal,
    tenantId: tenant._id,
  });

  await publish(TOPICS.COMMENT_ADDED, {
    tenantId: tenant._id, ticketId, commentId: comment._id,
    actorId: user.id, isInternal,
  });

  // Only broadcast public comments to the tenant room — keep internal notes server-side
  if (!isInternal) {
    emitter.toTenant(tenant._id, 'comment:added', {
      ticketId,
      commentId: comment._id,
      actorId:   user.id,
      tenantId:  String(tenant._id),
    });
  }

  return comment;
};

const listComments = async (ticketId, user, tenant) => {
  // Enforces ticket ownership for customers
  await getTicketById(ticketId, user, tenant);

  const filter = { ticketId, tenantId: tenant._id };

  // Customers cannot see internal notes
  if (user.role === 'customer') {
    filter.isInternal = false;
  }

  return Comment.find(filter)
    .populate('author', 'name email role')
    .sort({ createdAt: 1 });
};

const deleteComment = async (commentId, user, tenant) => {
  const comment = await Comment.findOne({ _id: commentId, tenantId: tenant._id });
  if (!comment) throw new AppError('Comment not found', 404);

  const isOwner = comment.author.toString() === user.id;
  if (!isOwner && user.role !== 'admin') {
    throw new AppError('Not authorized to delete this comment', 403);
  }

  await comment.deleteOne();
  return comment;
};

module.exports = { addComment, listComments, deleteComment };
