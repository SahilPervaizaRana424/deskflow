let _io = null;

const init = (io) => {
  _io = io;
};

/*
  Emit an event to all sockets in a tenant room.
  Room name: tenant:<tenantId>

  Usage (from a service after a mutation):
    emitter.toTenant(tenantId, 'ticket:updated', { ticketId, status })
*/
const toTenant = (tenantId, event, data) => {
  if (!_io) return;
  _io.to(`tenant:${tenantId}`).emit(event, { ...data, _at: new Date().toISOString() });
};

/*
  Emit to a single connected socket by socketId.
  Used for private acknowledgements.
*/
const toSocket = (socketId, event, data) => {
  if (!_io) return;
  _io.to(socketId).emit(event, data);
};

module.exports = { init, toTenant, toSocket };
