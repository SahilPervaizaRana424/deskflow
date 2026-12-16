const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { jwt: jwtConfig, frontend } = require('../config/env');
const Ticket = require('../models/Ticket');
const emitter = require('./emitter');
const presence = require('./presence');
const logger = require('../utils/logger');

const init = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || origin === frontend.url) return callback(null, true);
        callback(new Error('Socket.IO origin not allowed'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  emitter.init(io);

  // JWT auth middleware for every socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, jwtConfig.accessSecret);
      socket.user = {
        id:       String(decoded.sub),
        tenantId: String(decoded.tenantId),
        role:     decoded.role,
      };
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const { id: socketId, user } = socket;
    const { tenantId, id: userId, role } = user;

    // Join the tenant broadcast room
    socket.join(`tenant:${tenantId}`);

    presence.join(tenantId, userId, socketId);
    logger.debug('Socket connected', { socketId, userId, role, tenantId });

    emitter.toTenant(tenantId, 'presence:update', {
      onlineUsers: presence.getOnlineUsers(tenantId),
    });

    socket.on('presence:get', () => {
      socket.emit('presence:list', {
        onlineUsers: presence.getOnlineUsers(tenantId),
      });
    });

    // Subscribe to a specific ticket room — verify the user can access this ticket
    socket.on('ticket:subscribe', async (ticketId) => {
      if (!ticketId) return;

      try {
        const query = { _id: ticketId, tenantId };
        // Customers can only subscribe to their own tickets
        if (role === 'customer') {
          query.createdBy = userId;
        }

        const ticket = await Ticket.findOne(query).lean();
        if (!ticket) {
          socket.emit('ticket:subscribe:error', { ticketId, message: 'Access denied or ticket not found' });
          return;
        }

        socket.join(`ticket:${ticketId}`);
        logger.debug('Socket subscribed to ticket', { socketId, ticketId, role });
      } catch (err) {
        logger.warn('ticket:subscribe error', { err: err.message, ticketId });
      }
    });

    socket.on('ticket:unsubscribe', (ticketId) => {
      if (!ticketId) return;
      socket.leave(`ticket:${ticketId}`);
    });

    socket.on('disconnect', () => {
      presence.leave(tenantId, userId, socketId);
      logger.debug('Socket disconnected', { socketId, userId });

      emitter.toTenant(tenantId, 'presence:update', {
        onlineUsers: presence.getOnlineUsers(tenantId),
      });
    });
  });

  logger.info('Socket.IO initialized');
  return io;
};

module.exports = { init };
