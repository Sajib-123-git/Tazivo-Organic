const bcrypt = require('bcryptjs');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const userRepo = require('../repositories/userRepository');
const cartRepo = require('../repositories/cartRepository');

const BCRYPT_ROUNDS = 10;

async function listUsers(filters) {
  return userRepo.findAllUsers(filters);
}

async function getUserById(userId) {
  const user = await userRepo.findUserById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

async function createUser({ fullName, email, phone, password, role = 'CUSTOMER' }) {
  const normalizedRole = role.toUpperCase();
  if (!['CUSTOMER', 'FARMER'].includes(normalizedRole)) {
    throw new AppError('Self-registration role must be CUSTOMER or FARMER', 400);
  }

  const existing = await userRepo.findUserByEmail(email);
  if (existing) {
    throw new AppError('Email address is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const createdUserId = await withTransaction(async (connection) => {
    const roleRecord = await userRepo.findRoleByName(normalizedRole, connection);
    if (!roleRecord) {
      throw new AppError(`Role ${normalizedRole} is not configured in database`, 500);
    }

    const userId = await userRepo.createUser(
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

    if (normalizedRole === 'CUSTOMER') {
      await cartRepo.ensureCartForUser(userId, connection);
    }

    return userId;
  });

  return userRepo.findUserById(createdUserId);
}

async function updateUserProfile(userId, payload) {
  const affected = await userRepo.updateUserProfile(userId, payload);
  if (!affected) {
    throw new AppError('User not found', 404);
  }
  return userRepo.findUserById(userId);
}

async function listUserAddresses(userId) {
  await getUserById(userId);
  return userRepo.findAddressesByUserId(userId);
}

async function addUserAddress(userId, payload) {
  await getUserById(userId);
  const addressId = await userRepo.createAddress({ userId, ...payload });
  const addresses = await userRepo.findAddressesByUserId(userId);
  return addresses.find((a) => a.ADDRESS_ID === addressId) || addresses[0];
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUserProfile,
  listUserAddresses,
  addUserAddress,
};
