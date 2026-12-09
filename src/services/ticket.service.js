const Ticket = require('../models/Ticket');
const AppError = require('../utils/AppError');
const { isValidTransition } = require('../utils/statusFlow');
const cache = require('../services/cache.service');
const { publish, TOPICS } = require('../services/event.service');
const emitter = require('../sockets/emitter');

const bustTicketCache = (tenantId) =>
  cache.delByPattern(`t:${tenantId}:http:tickets:*`);

const createTicket = async (data, user, tenant) => {
  const ticket = await Ticket.create({
    ...data,
    createdBy: user.id,
    tenantId: tenant._id,
  });
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_CREATED, {
      tenantId: tenant._id, ticketId: ticket._id,
      actorId: user.id, title: ticket.title, priority: ticket.priority,
    }),
  ]);
  emitter.toTenant(tenant._id, 'ticket:created', { ticket });
  return ticket;
};

const listTickets = async (filters, tenant) => {
  const query = { tenantId: tenant._id };

  if (filters.status)   query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.assignedTo) query.assignedTo = filters.assignedTo;

  const page  = Math.max(parseInt(filters.page, 10) || 1, 1);
  const limit = Math.min(parseInt(filters.limit, 10) || 20, 100);
  const skip  = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Ticket.countDocuments(query),
  ]);

  return { tickets, total, page, limit };
};

const getTicketById = async (id, tenant) => {
  const ticket = await Ticket.findOne({ _id: id, tenantId: tenant._id })
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email');

  if (!ticket) throw new AppError('Ticket not found', 404);
  return ticket;
};

const updateTicket = async (id, data, user, tenant) => {
  const ticket = await getTicketById(id, tenant);

  // only owner, assigned agent, or admin can update
  const isOwner   = ticket.createdBy._id.toString() === user.id;
  const isAssigned = ticket.assignedTo?._id?.toString() === user.id;
  const isPrivileged = ['admin', 'agent'].includes(user.role);

  if (!isOwner && !isAssigned && !isPrivileged) {
    throw new AppError('Not authorized to update this ticket', 403);
  }

  Object.assign(ticket, data);
  const updated = await ticket.save();
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_UPDATED, {
      tenantId: tenant._id, ticketId: updated._id, actorId: user.id, changes: data,
    }),
  ]);
  emitter.toTenant(tenant._id, 'ticket:updated', { ticketId: updated._id, changes: data });
  return updated;
};

const changeStatus = async (id, newStatus, user, tenant) => {
  const ticket = await getTicketById(id, tenant);

  if (!isValidTransition(ticket.status, newStatus)) {
    throw new AppError(
      `Cannot transition from '${ticket.status}' to '${newStatus}'`,
      422
    );
  }

  ticket.status = newStatus;
  if (newStatus === 'resolved') ticket.resolvedAt = new Date();
  if (newStatus === 'closed')   ticket.closedAt   = new Date();

  const updated = await ticket.save();
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_STATUS_CHANGED, {
      tenantId: tenant._id, ticketId: updated._id, actorId: user.id,
      from: ticket.status, to: newStatus,
    }),
  ]);
  emitter.toTenant(tenant._id, 'ticket:status_changed', {
    ticketId: updated._id, from: ticket.status, to: newStatus,
  });
  return updated;
};

const assignTicket = async (id, agentId, tenant) => {
  const ticket = await getTicketById(id, tenant);
  ticket.assignedTo = agentId || null;
  const updated = await ticket.save();
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_ASSIGNED, {
      tenantId: tenant._id, ticketId: updated._id, assignedTo: agentId || null,
    }),
  ]);
  emitter.toTenant(tenant._id, 'ticket:assigned', {
    ticketId: updated._id, assignedTo: agentId || null,
  });
  return updated;
};

const deleteTicket = async (id, tenant) => {
  const ticket = await Ticket.findOneAndDelete({ _id: id, tenantId: tenant._id });
  if (!ticket) throw new AppError('Ticket not found', 404);
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_DELETED, {
      tenantId: tenant._id, ticketId: ticket._id,
    }),
  ]);
  return ticket;
};

module.exports = {
  createTicket,
  listTickets,
  getTicketById,
  updateTicket,
  changeStatus,
  assignTicket,
  deleteTicket,
};
