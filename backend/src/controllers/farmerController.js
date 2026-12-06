const asyncHandler = require('../utils/asyncHandler');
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
  const farmer = await farmerService.createFarmer(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Farmer profile created (PENDING approval)', data: farmer });
});

const updateFarmer = asyncHandler(async (req, res) => {
  const farmer = await farmerService.updateFarmer(Number(req.params.id), req.body);
  sendSuccess(res, { message: 'Farmer profile updated', data: farmer });
});

module.exports = {
  listFarmers,
  getFarmerById,
  createFarmer,
  updateFarmer,
};
