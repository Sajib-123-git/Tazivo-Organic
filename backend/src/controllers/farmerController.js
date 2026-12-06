const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const farmerService = require('../services/farmerService');

const listFarmers = asyncHandler(async (req, res) => {
  const farmers = await farmerService.listFarmers({
    verificationStatus: req.query.verificationStatus,
  });
  sendSuccess(res, { data: farmers });
});

const getFarmerById = asyncHandler(async (req, res) => {
  const farmer = await farmerService.getFarmerById(Number(req.params.id));
  sendSuccess(res, { data: farmer });
});

const createFarmer = asyncHandler(async (req, res) => {
  const targetUserId = req.user.role === 'ADMIN' ? req.body.userId || req.user.userId : req.user.userId;
  const farmer = await farmerService.createFarmer({ ...req.body, userId: targetUserId });
  sendSuccess(res, { statusCode: 201, message: 'Farmer profile created (PENDING approval)', data: farmer });
});

const updateFarmer = asyncHandler(async (req, res) => {
  const farmerId = Number(req.params.id);
  if (req.user.role === 'FARMER' && req.user.farmerId !== farmerId) {
    throw new AppError('Forbidden: cannot modify another farmer profile', 403);
  }
  const farmer = await farmerService.updateFarmer(farmerId, req.body);
  sendSuccess(res, { message: 'Farmer profile updated', data: farmer });
});

const getMyDashboard = asyncHandler(async (req, res) => {
  if (!req.user.farmerId) {
    throw new AppError('Farmer profile not found for this user', 404);
  }
  const dashboard = await farmerService.getMyDashboard(req.user.farmerId);
  sendSuccess(res, { data: dashboard });
});

const getMySalesHistory = asyncHandler(async (req, res) => {
  if (!req.user.farmerId) {
    throw new AppError('Farmer profile not found for this user', 404);
  }
  const sales = await farmerService.getMySalesHistory(req.user.farmerId);
  sendSuccess(res, { data: sales });
});

module.exports = {
  listFarmers,
  getFarmerById,
  createFarmer,
  updateFarmer,
  getMyDashboard,
  getMySalesHistory,
};
