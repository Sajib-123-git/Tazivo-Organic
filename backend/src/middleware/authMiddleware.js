const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const tokenBlacklist = require('../utils/tokenBlacklist');
const userRepo = require('../repositories/userRepository');
const farmerRepo = require('../repositories/farmerRepository');

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  return token || null;
}

async function resolveUserFromToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Authentication token has expired', 401);
    }
    throw new AppError('Invalid authentication token', 401);
  }

  if (tokenBlacklist.isTokenRevoked(decoded.jti)) {
    throw new AppError('Session has been logged out. Please login again.', 401);
  }

  const user = await userRepo.findUserById(decoded.sub);
  if (!user) {
    throw new AppError('User associated with token no longer exists', 401);
  }
  if (user.STATUS === 'SUSPENDED') {
    throw new AppError('Account is suspended. Contact administrator.', 403);
  }

  let farmer = null;
  if (user.ROLE_NAME === 'FARMER') {
    farmer = await farmerRepo.findFarmerByUserId(user.USER_ID);
  }

  return {
    userId: user.USER_ID,
    role: user.ROLE_NAME,
    email: user.EMAIL,
    fullName: user.FULL_NAME,
    status: user.STATUS,
    farmerId: farmer ? farmer.FARMER_ID : null,
    farmerVerificationStatus: farmer ? farmer.VERIFICATION_STATUS : null,
    tokenJti: decoded.jti,
    tokenExp: decoded.exp,
  };
}

/**
 * Strictly require a valid, non-revoked JWT Bearer token.
 */
async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Provide a Bearer token.', 401));
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Optional authentication for public endpoints that adjust visibility when logged in.
 */
async function optionalAuthenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  authenticate,
  optionalAuthenticate,
};
