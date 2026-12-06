const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const tokenBlacklist = require('../utils/tokenBlacklist');
const userRepo = require('../repositories/userRepository');
const farmerRepo = require('../repositories/farmerRepository');
const cartRepo = require('../repositories/cartRepository');

const BCRYPT_ROUNDS = 10;

function signAuthToken({ userId, role, farmerId = null }) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: userId,
      role,
      farmerId,
      jti,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

/**
 * Register a new CUSTOMER account and initialize their shopping cart.
 */
async function registerCustomer({ fullName, email, phone, password }) {
  const existing = await userRepo.findUserByEmail(email);
  if (existing) {
    throw new AppError('Email address is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const userId = await withTransaction(async (connection) => {
    const roleRecord = await userRepo.findRoleByName('CUSTOMER', connection);
    if (!roleRecord) {
      throw new AppError('CUSTOMER role is not configured in database', 500);
    }

    const createdId = await userRepo.createUser(
      {
        roleId: roleRecord.ROLE_ID,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone ? phone.trim() : null,
        passwordHash,
        status: 'ACTIVE',
      },
      connection
    );

    await cartRepo.ensureCartForUser(createdId, connection);
    return createdId;
  });

  const user = await userRepo.findUserById(userId);
  const token = signAuthToken({ userId: user.USER_ID, role: user.ROLE_NAME });
  return { user, token };
}

/**
 * Register a new FARMER account and their PENDING farm profile atomically.
 */
async function registerFarmer({
  fullName,
  email,
  phone,
  password,
  farmName,
  farmLocation,
  certificationNo,
  certificationBody,
  bio,
}) {
  const existing = await userRepo.findUserByEmail(email);
  if (existing) {
    throw new AppError('Email address is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { userId, farmerId } = await withTransaction(async (connection) => {
    const roleRecord = await userRepo.findRoleByName('FARMER', connection);
    if (!roleRecord) {
      throw new AppError('FARMER role is not configured in database', 500);
    }

    const createdUserId = await userRepo.createUser(
      {
        roleId: roleRecord.ROLE_ID,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone ? phone.trim() : null,
        passwordHash,
        status: 'ACTIVE',
      },
      connection
    );

    const createdFarmerId = await farmerRepo.createFarmer(
      {
        userId: createdUserId,
        farmName: farmName.trim(),
        farmLocation: farmLocation.trim(),
        certificationNo,
        certificationBody,
        bio,
      },
      connection
    );

    return { userId: createdUserId, farmerId: createdFarmerId };
  });

  const [user, farmer] = await Promise.all([
    userRepo.findUserById(userId),
    farmerRepo.findFarmerById(farmerId),
  ]);
  const token = signAuthToken({
    userId: user.USER_ID,
    role: user.ROLE_NAME,
    farmerId: farmer.FARMER_ID,
  });

  return { user, farmer, token };
}

/**
 * Unified registration dispatcher (blocks self-registration as ADMIN).
 */
async function register(payload) {
  const role = (payload.role || 'CUSTOMER').toUpperCase();
  if (role === 'ADMIN') {
    throw new AppError('Public registration as ADMIN is not allowed', 403);
  }
  if (role === 'FARMER') {
    return registerFarmer(payload);
  }
  return registerCustomer(payload);
}

/**
 * Authenticate user credentials with bcrypt and issue signed JWT.
 */
async function login({ email, password }) {
  const record = await userRepo.findUserByEmail(email.trim());
  if (!record) {
    throw new AppError('Invalid email or password', 401);
  }

  if (record.STATUS === 'SUSPENDED') {
    throw new AppError('Account is suspended. Contact administrator.', 403);
  }

  const isPasswordValid = await bcrypt.compare(password, record.PASSWORD_HASH);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  let farmer = null;
  if (record.ROLE_NAME === 'FARMER') {
    farmer = await farmerRepo.findFarmerByUserId(record.USER_ID);
  }

  const user = await userRepo.findUserById(record.USER_ID);
  const token = signAuthToken({
    userId: user.USER_ID,
    role: user.ROLE_NAME,
    farmerId: farmer ? farmer.FARMER_ID : null,
  });

  return { user, farmer, token };
}

/**
 * Revoke active JWT token on server side until its natural expiration.
 */
function logout({ tokenJti, tokenExp }) {
  tokenBlacklist.revokeToken(tokenJti, tokenExp);
}

async function getProfile(userId) {
  const user = await userRepo.findUserById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  let farmer = null;
  if (user.ROLE_NAME === 'FARMER') {
    farmer = await farmerRepo.findFarmerByUserId(userId);
  }
  return { user, farmer };
}

async function updateProfile(authUser, { fullName, phone, farmName, farmLocation, bio }) {
  await userRepo.updateUserProfile(authUser.userId, { fullName, phone });

  if (authUser.role === 'FARMER' && authUser.farmerId && (farmName || farmLocation || bio)) {
    await farmerRepo.updateFarmer(authUser.farmerId, {
      farmName,
      farmLocation,
      bio,
    });
  }

  return getProfile(authUser.userId);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const userWithHash = await userRepo.findUserByEmail(
    (await userRepo.findUserById(userId)).EMAIL
  );
  const matches = await bcrypt.compare(currentPassword, userWithHash.PASSWORD_HASH);
  if (!matches) {
    throw new AppError('Current password is incorrect', 401);
  }

  const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await userRepo.updateUserPassword(userId, newHash);
}

module.exports = {
  registerCustomer,
  registerFarmer,
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
};
