const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const userService = require('../services/userService');

const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers({
    role: req.query.role,
    status: req.query.status,
  });
  sendSuccess(res, { data: users });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(Number(req.params.id));
  sendSuccess(res, { data: user });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  sendSuccess(res, { statusCode: 201, message: 'User created successfully', data: user });
});

const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(Number(req.params.id), req.body);
  sendSuccess(res, { message: 'User profile updated', data: user });
});

const listUserAddresses = asyncHandler(async (req, res) => {
  const addresses = await userService.listUserAddresses(Number(req.params.id));
  sendSuccess(res, { data: addresses });
});

const addUserAddress = asyncHandler(async (req, res) => {
  const address = await userService.addUserAddress(Number(req.params.id), req.body);
  sendSuccess(res, { statusCode: 201, message: 'Address added', data: address });
});

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUserProfile,
  listUserAddresses,
  addUserAddress,
};
