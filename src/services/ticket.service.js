const Ticket = require('../models/Ticket');
const User = require('../models/User');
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

const listTickets = async (filters, user, tenant) => {
  const query = { tenantId: tenant._id };

  // Customers see only tickets they created
  if (user.role === 'customer') {
    query.createdBy = user.id;
  }

  if (filters.status)     query.status = filters.status;
  if (filters.priority)   query.priority = filters.priority;
  if (filters.assignedTo) query.assignedTo = filters.assignedTo;

  // Case-insensitive text search across title and description
  if (filters.search) {
    const regex = new RegExp(filters.search, 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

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

  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getTicketById = async (id, user, tenant) => {
  const query = { _id: id, tenantId: tenant._id };

  // Customers can only access their own tickets
  if (user && user.role === 'customer') {
    query.createdBy = user.id;
  }

  const ticket = await Ticket.findOne(query)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email');

  if (!ticket) throw new AppError('Ticket not found', 404);
  return ticket;
};

const updateTicket = async (id, data, user, tenant) => {
  const ticket = await getTicketById(id, user, tenant);

  // Extract status separately — it goes through the state machine
  const { status, ...otherData } = data;

  // Customers may only update their own ticket's title/description/priority/tags
  if (user.role === 'customer') {
    const forbidden = ['status', 'assignedTo'];
    for (const key of forbidden) {
      if (data[key] !== undefined) {
        throw new AppError('Customers cannot change ticket status or assignment', 403);
      }
    }
    if (status !== undefined) {
      throw new AppError('Customers cannot change ticket status', 403);
    }
  }

  // If status is included in the update, validate the transition
  if (status !== undefined) {
    if (!isValidTransition(ticket.status, status)) {
      throw new AppError(
        `Cannot transition from '${ticket.status}' to '${status}'`,
        409
      );
    }
    otherData.status = status;
    if (status === 'resolved') otherData.resolvedAt = new Date();
    if (status === 'closed')   otherData.closedAt   = new Date();
  }

  Object.assign(ticket, otherData);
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
  // Customers cannot change status
  if (user.role === 'customer') {
    throw new AppError('Customers cannot change ticket status', 403);
  }

  const ticket = await getTicketById(id, user, tenant);
  const previousStatus = ticket.status;

  if (!isValidTransition(previousStatus, newStatus)) {
    throw new AppError(
      `Cannot transition from '${previousStatus}' to '${newStatus}'`,
      409
    );
  }

  ticket.status = newStatus;
  if (newStatus === 'resolved') ticket.resolvedAt = new Date();
  if (newStatus === 'closed')   ticket.closedAt   = new Date();

  const updated = await ticket.save();

  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_STATUS_CHANGED, {
      tenantId: tenant._id,
      ticketId: updated._id,
      actorId:  user.id,
      from:     previousStatus,
      to:       newStatus,
    }),
  ]);

  emitter.toTenant(tenant._id, 'ticket:status_changed', {
    ticketId: updated._id,
    from:     previousStatus,
    to:       newStatus,
    actorId:  user.id,
    tenantId: tenant._id,
  });

  return updated;
};

const assignTicket = async (id, agentId, user, tenant) => {
  // Validate that agentId belongs to this tenant (if provided)
  if (agentId) {
    const agent = await User.findOne({ _id: agentId, tenantId: tenant._id, role: { $in: ['admin', 'agent'] } });
    if (!agent) throw new AppError('Agent not found in this tenant', 404);
  }

  const ticket = await getTicketById(id, user, tenant);
  ticket.assignedTo = agentId || null;
  const updated = await ticket.save();
  await Promise.all([
    bustTicketCache(tenant._id),
    publish(TOPICS.TICKET_ASSIGNED, {
      tenantId: tenant._id, ticketId: updated._id, assignedTo: agentId || null, actorId: user.id,
    }),
  ]);
  emitter.toTenant(tenant._id, 'ticket:assigned', {
    ticketId: updated._id, assignedTo: agentId || null, actorId: user.id, tenantId: tenant._id,
  });
  return updated;
};

const deleteTicket = async (id, user, tenant) => {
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
