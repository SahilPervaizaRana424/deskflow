const cacheService = require('../services/cache.service');

/*
  Route-level response cache.

  Usage:
    router.get('/', cacheMiddleware('tickets', 60), listTickets)

  Key = t:<tenantId>:http:<name>:<query-string>
  TTL defaults to the env CACHE_TTL if not passed.

  Requires tenantContext and authenticate to run first so req.tenant exists.
*/
const cacheMiddleware = (name, ttl) => async (req, res, next) => {
  if (!req.tenant) return next();

  const qs  = new URLSearchParams(req.query).toString();
  const key = cacheService.tenantKey(req.tenant._id, 'http', name, qs || 'default');

  const cached = await cacheService.get(key);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.json(cached);
  }

  // intercept res.json so we can store the response before sending
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200) {
      cacheService.set(key, body, ttl);
    }
    res.setHeader('X-Cache', 'MISS');
    return originalJson(body);
  };

  next();
};

module.exports = cacheMiddleware;
