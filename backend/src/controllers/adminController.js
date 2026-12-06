const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const adminService = require('../services/adminService');

const getDashboard = asyncHandler(async (req, res) => {
  const stats = await adminService.getDashboard();
  sendSuccess(res, { data: stats });
});

const getPendingApprovals = asyncHandler(async (req, res) => {
  const queue = await adminService.getPendingApprovals();
  sendSuccess(res, { data: queue });
});

const decideFarmerApproval = asyncHandler(async (req, res) => {
  const farmer = await adminService.decideFarmerApproval(Number(req.params.farmerId), {
    status: req.body.status,
    adminUserId: req.user.userId,
  });
  sendSuccess(res, { message: `Farmer ${req.body.status.toUpperCase()}`, data: farmer });
});

const decideProductApproval = asyncHandler(async (req, res) => {
  const product = await adminService.decideProductApproval(Number(req.params.productId), {
    status: req.body.status,
    rejectionReason: req.body.rejectionReason,
    adminUserId: req.user.userId,
  });
  sendSuccess(res, { message: `Product ${req.body.status.toUpperCase()}`, data: product });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(Number(req.params.userId), req.body.status);
  sendSuccess(res, { message: 'User status updated', data: user });
});

const getSalesReport = asyncHandler(async (req, res) => {
  const report = await adminService.getSalesReport({
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  });
  sendSuccess(res, { data: report });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await adminService.getAdvancedAnalytics({
    minFarmerRevenue: req.query.minFarmerRevenue,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  });
  sendSuccess(res, { data: analytics });
});

const getAuditHistory = asyncHandler(async (req, res) => {
  const logs = await adminService.getAuditHistory({
    source: req.query.source,
    limit: req.query.limit || 60,
  });
  sendSuccess(res, { data: logs });
});

const listDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await adminService.listDeliveries({ status: req.query.status });
  sendSuccess(res, { data: deliveries });
});

const updateDelivery = asyncHandler(async (req, res) => {
  const updated = await adminService.updateDeliveryMetadata(Number(req.params.orderId), {
    ...req.body,
    adminUserId: req.user.userId,
  });
  sendSuccess(res, { message: 'Delivery details updated', data: updated });
});

module.exports = {
  getDashboard,
  getPendingApprovals,
  decideFarmerApproval,
  decideProductApproval,
  updateUserStatus,
  getSalesReport,
  getAnalytics,
  getAuditHistory,
  listDeliveries,
  updateDelivery,
};
