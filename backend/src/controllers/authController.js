const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/authService');

const registerCustomer = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Customer registered successfully',
    data: result,
  });
});

const registerFarmer = asyncHandler(async (req, res) => {
  const result = await authService.registerFarmer(req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Farmer registered successfully (farm verification pending admin review)',
    data: result,
  });
});

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  sendSuccess(res, {
    message: 'Login successful',
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  authService.logout(req.user);
  sendSuccess(res, {
    message: 'Logged out successfully. Token has been revoked.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  const profile = await authService.getProfile(req.user.userId);
  sendSuccess(res, { data: profile });
});

const updateMe = asyncHandler(async (req, res) => {
  const profile = await authService.updateProfile(req.user, req.body);
  sendSuccess(res, { message: 'Profile updated successfully', data: profile });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.userId, req.body);
  sendSuccess(res, { message: 'Password updated successfully' });
});

module.exports = {
  registerCustomer,
  registerFarmer,
  register,
  login,
  logout,
  getMe,
  updateMe,
  changePassword,
};
