const AppError = require('../utils/AppError');

/**
 * Restrict route access to users matching one of the allowed RBAC roles.
 */
function authorizeRoles(...allowedRoles) {
  const normalized = allowedRoles.map((r) => r.toUpperCase());

  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!normalized.includes(req.user.role)) {
      return next(
        new AppError(`Access denied. Required role: ${normalized.join(' or ')}`, 403)
      );
    }
    return next();
  };
}

/**
 * Ensure user accesses only their own resource (:id or :userId), unless ADMIN.
 */
function authorizeSelfOrAdmin(paramName = 'id') {
  return function ownershipGuard(req, res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (req.user.role === 'ADMIN') {
      return next();
    }
    const targetUserId = Number(req.params[paramName]);
    if (targetUserId !== req.user.userId) {
      return next(new AppError('Forbidden: cannot access another user resource', 403));
    }
    return next();
  };
}

module.exports = {
  authorizeRoles,
  authorizeSelfOrAdmin,
};
