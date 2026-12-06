const AppError = require('../utils/AppError');

/**
 * Lightweight, zero-dependency request validator middleware factory.
 * Checks req.body, req.params, or req.query against declarative rules.
 */
function validateRequest(rules) {
  return function validator(req, res, next) {
    const errors = [];

    for (const rule of rules) {
      const source = req[rule.location || 'body'] || {};
      const value = source[rule.field];
      const isMissing = value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

      if (rule.required && isMissing) {
        errors.push({ field: rule.field, message: `${rule.field} is required` });
        continue;
      }

      if (isMissing) {
        continue;
      }

      if (rule.type === 'number') {
        const num = Number(value);
        if (Number.isNaN(num)) {
          errors.push({ field: rule.field, message: `${rule.field} must be a valid number` });
          continue;
        }
        if (rule.min !== undefined && num < rule.min) {
          errors.push({ field: rule.field, message: `${rule.field} must be >= ${rule.min}` });
        }
        if (rule.max !== undefined && num > rule.max) {
          errors.push({ field: rule.field, message: `${rule.field} must be <= ${rule.max}` });
        }
      }

      if (rule.type === 'integer') {
        const num = Number(value);
        if (!Number.isInteger(num)) {
          errors.push({ field: rule.field, message: `${rule.field} must be an integer` });
          continue;
        }
        if (rule.min !== undefined && num < rule.min) {
          errors.push({ field: rule.field, message: `${rule.field} must be >= ${rule.min}` });
        }
        if (rule.max !== undefined && num > rule.max) {
          errors.push({ field: rule.field, message: `${rule.field} must be <= ${rule.max}` });
        }
      }

      if (rule.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (typeof value !== 'string' || !emailRegex.test(value.trim())) {
          errors.push({ field: rule.field, message: `${rule.field} must be a valid email address` });
        }
      }

      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push({ field: rule.field, message: `${rule.field} must be a string` });
      }

      if (rule.minLength !== undefined && String(value).trim().length < rule.minLength) {
        errors.push({
          field: rule.field,
          message: `${rule.field} must be at least ${rule.minLength} characters`,
        });
      }

      if (rule.enum && !rule.enum.includes(value)) {
        errors.push({
          field: rule.field,
          message: `${rule.field} must be one of: ${rule.enum.join(', ')}`,
        });
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }

    return next();
  };
}

/**
 * Validate positive numeric ID route parameter (e.g. :id, :userId, :productId).
 */
function validatePositiveIntParam(paramName) {
  return validateRequest([
    { location: 'params', field: paramName, required: true, type: 'integer', min: 1 },
  ]);
}

module.exports = {
  validateRequest,
  validatePositiveIntParam,
};
