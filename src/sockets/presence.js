/*
  Tracks which users are online per tenant.
  Stored in a plain in-process Map — good enough for single-instance deployments.
  For multi-instance deployments replace with a Redis set.

  Structure: Map<tenantId, Map<userId, Set<socketId>>>
  One user can have multiple browser tabs / sockets open.
*/
const online = new Map();

const join = (tenantId, userId, socketId) => {
  const tid = String(tenantId);
  const uid = String(userId);

  if (!online.has(tid)) online.set(tid, new Map());
  const tenant = online.get(tid);

  if (!tenant.has(uid)) tenant.set(uid, new Set());
  tenant.get(uid).add(socketId);
};

const leave = (tenantId, userId, socketId) => {
  const tid = String(tenantId);
  const uid = String(userId);

  const tenant = online.get(tid);
  if (!tenant) return;

  const sockets = tenant.get(uid);
  if (!sockets) return;

  sockets.delete(socketId);
  if (sockets.size === 0) tenant.delete(uid);
  if (tenant.size === 0)  online.delete(tid);
};

// returns an array of userId strings currently online in the tenant
const getOnlineUsers = (tenantId) => {
  const tenant = online.get(String(tenantId));
  if (!tenant) return [];
  return Array.from(tenant.keys());
};

const isOnline = (tenantId, userId) => {
  return online.get(String(tenantId))?.has(String(userId)) ?? false;
};

module.exports = { join, leave, getOnlineUsers, isOnline };
