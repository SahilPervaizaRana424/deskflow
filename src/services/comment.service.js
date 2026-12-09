const Comment = require('../models/Comment');
const { getTicketById } = require('./ticket.service');
const AppError = require('../utils/AppError');
const { publish, TOPICS } = require('./event.service');
const emitter = require('../sockets/emitter');

const addComment = async ({ body, isInternal = false }, ticketId, user, tenant) => {
  // ensure ticket exists in this tenant
  await getTicketById(ticketId, tenant);

  // only agents/admins can post internal notes
  if (isInternal && !['admin', 'agent'].includes(user.role)) {
    throw new AppError('Only agents can post internal notes', 403);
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

  // only push public comments to the tenant room — internal notes stay server-side
  if (!isInternal) {
    emitter.toTenant(tenant._id, 'comment:added', {
      ticketId, commentId: comment._id, actorId: user.id,
    });
  }

  return comment;
};

const listComments = async (ticketId, user, tenant) => {
  await getTicketById(ticketId, tenant);

  const filter = { ticketId, tenantId: tenant._id };

  // regular users cannot see internal notes
  if (user.role === 'user') {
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
