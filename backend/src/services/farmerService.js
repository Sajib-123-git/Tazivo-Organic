const AppError = require('../utils/AppError');
const farmerRepo = require('../repositories/farmerRepository');
const userRepo = require('../repositories/userRepository');

async function listFarmers(filters) {
  return farmerRepo.findAllFarmers(filters);
}

async function getFarmerById(farmerId) {
  const farmer = await farmerRepo.findFarmerById(farmerId);
  if (!farmer) {
    throw new AppError('Farmer profile not found', 404);
  }
  return farmer;
}

async function createFarmer(payload) {
  const user = await userRepo.findUserById(payload.userId);
  if (!user) {
    throw new AppError('Referenced user does not exist', 404);
  }
  if (user.ROLE_NAME !== 'FARMER') {
    throw new AppError('User must have FARMER role to create a farmer profile', 400);
  }

  const farmerId = await farmerRepo.createFarmer(payload);
  return farmerRepo.findFarmerById(farmerId);
}

async function updateFarmer(farmerId, payload) {
  const affected = await farmerRepo.updateFarmer(farmerId, payload);
  if (!affected) {
    throw new AppError('Farmer profile not found', 404);
  }
  return farmerRepo.findFarmerById(farmerId);
}

async function getMyDashboard(farmerId) {
  const [profile, stats] = await Promise.all([
    getFarmerById(farmerId),
    farmerRepo.getFarmerDashboardStats(farmerId),
  ]);
  return { profile, stats };
}

async function getMySalesHistory(farmerId) {
  return farmerRepo.findFarmerSalesHistory(farmerId);
}

module.exports = {
  listFarmers,
  getFarmerById,
  createFarmer,
  updateFarmer,
  getMyDashboard,
  getMySalesHistory,
};
