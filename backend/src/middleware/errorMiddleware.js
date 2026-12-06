const env = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Translate Oracle error codes (ORA-*, NJS-*) into clean, safe HTTP responses.
 */
function mapOracleError(err) {
  if (!err) return null;

  // Handle Oracle connection, pool, and network outages cleanly as 503 Service Unavailable
  const msg = String(err.message || '');
  const code = String(err.code || '');
  const connectionErrorNums = new Set([3113, 3114, 3135, 1033, 1034, 12170, 12514, 12541, 12545]);
  if (
    code.startsWith('NJS-') ||
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    connectionErrorNums.has(err.errorNum) ||
    /NJS-\d+|ORA-125\d+|ORA-0311[34]/i.test(msg)
  ) {
    return new AppError(
      'Database service is temporarily unavailable. Please try again shortly.',
      503
    );
  }

  if (typeof err.errorNum !== 'number') {
    return null;
  }

  switch (err.errorNum) {
    case 1:
      return new AppError('Duplicate value violates a unique database constraint.', 409);
    case 2290:
      return new AppError('Value violates a database check constraint (e.g., negative stock or invalid status).', 400);
    case 2291:
      return new AppError('Referenced parent record does not exist.', 400);
    case 2292:
      return new AppError('Cannot delete or modify record because dependent records exist.', 409);
    case 1400:
      return new AppError('A required database field is missing.', 400);
    default:
      // Application-defined PL/SQL errors (-20000 .. -20999)
      if (err.errorNum >= 20000 && err.errorNum <= 20999) {
        const cleanMsg = (err.message || 'Business rule violation')
          .replace(/^ORA-\d+:\s*/i, '')
          .split('\n')[0]
          .trim();
        const status = err.errorNum === 20006 || err.errorNum === 20020 ? 409 : 400;
        return new AppError(cleanMsg, status);
      }
      return null;
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.',
    });
  }

  const mappedOracle = mapOracleError(err);
  const effectiveError = mappedOracle || err;

  const statusCode = effectiveError.statusCode || effectiveError.status || 500;
  const message =
    statusCode === 500 && env.nodeEnv === 'production'
      ? 'Internal server error'
      : effectiveError.message || 'Internal server error';

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  const body = {
    success: false,
    message,
  };

  if (effectiveError.errors) {
    body.errors = effectiveError.errors;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500 && err.stack) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
