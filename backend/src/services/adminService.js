const AppError = require('../utils/AppError');
const adminRepo = require('../repositories/adminRepository');
const farmerRepo = require('../repositories/farmerRepository');
const productRepo = require('../repositories/productRepository');
const userRepo = require('../repositories/userRepository');

async function getDashboard() {
  return adminRepo.getDashboardStats();
}

async function getPendingApprovals() {
  return adminRepo.getPendingModerationQueue();
}

async function decideFarmerApproval(farmerId, { status, adminUserId }) {
  const affected = await farmerRepo.updateFarmerApproval(farmerId, { status, adminUserId });
  if (!affected) {
    throw new AppError('Farmer profile not found', 404);
  }
  return farmerRepo.findFarmerById(farmerId);
}

async function decideProductApproval(productId, { status, rejectionReason, adminUserId }) {
  const affected = await productRepo.updateProductApproval(productId, {
    status,
    rejectionReason,
    adminUserId,
  });
  if (!affected) {
    throw new AppError('Product not found', 404);
  }
  return productRepo.findProductById(productId);
}

async function updateUserStatus(userId, status) {
  const affected = await userRepo.updateUserStatus(userId, status);
  if (!affected) {
    throw new AppError('User not found', 404);
  }
  return userRepo.findUserById(userId);
}

async function getSalesReport(dateRange) {
  return adminRepo.getSalesReport(dateRange);
}

async function getAdvancedAnalytics(filters) {
  return adminRepo.getAdvancedAnalytics(filters);
}

async function getAuditHistory(filters) {
  return adminRepo.getAuditHistory(filters);
}

async function listDeliveries(filters) {
  return adminRepo.findAllDeliveries(filters);
}

async function updateDeliveryMetadata(orderId, payload) {
  const affected = await adminRepo.updateDeliveryMetadata(orderId, payload);
  if (!affected) {
    throw new AppError('Delivery record not found for order', 404);
  }
  const all = await adminRepo.findAllDeliveries();
  return all.find((d) => d.ORDER_ID === Number(orderId));
}

module.exports = {
  getDashboard,
  getPendingApprovals,
  decideFarmerApproval,
  decideProductApproval,
  updateUserStatus,
  getSalesReport,
  getAdvancedAnalytics,
  getAuditHistory,
  listDeliveries,
  updateDeliveryMetadata,
};
