const AppError = require('../utils/AppError');

/**
 * Simple in-memory fixed-window rate limiter to protect auth endpoints from brute force.
 */
function createRateLimiter({ windowMs = 60 * 1000, maxRequests = 60 } = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || record.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > maxRequests) {
      return next(new AppError('Too many requests. Please wait a moment and try again.', 429));
    }

    return next();
  };
}

module.exports = {
  createRateLimiter,
};
