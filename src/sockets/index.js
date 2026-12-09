const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');
const emitter = require('./emitter');
const presence = require('./presence');
const logger = require('../utils/logger');

const init = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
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

    // join the tenant broadcast room
    socket.join(`tenant:${tenantId}`);

    // track presence
    presence.join(tenantId, userId, socketId);

    logger.debug('Socket connected', { socketId, userId, role, tenantId });

    // broadcast updated presence list to everyone in the tenant
    emitter.toTenant(tenantId, 'presence:update', {
      onlineUsers: presence.getOnlineUsers(tenantId),
    });

    // let the client request the current online list
    socket.on('presence:get', () => {
      socket.emit('presence:list', {
        onlineUsers: presence.getOnlineUsers(tenantId),
      });
    });

    // agent subscribes to a specific ticket room for granular updates
    socket.on('ticket:subscribe', (ticketId) => {
      if (!ticketId) return;
      socket.join(`ticket:${ticketId}`);
      logger.debug('Socket subscribed to ticket', { socketId, ticketId });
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
