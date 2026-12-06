const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

// Protect all Admin routes with strict JWT + ADMIN role check
router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', adminController.getDashboard);
router.get('/approvals/pending', adminController.getPendingApprovals);
router.get('/reports/sales', adminController.getSalesReport);
router.get('/analytics', adminController.getAnalytics);
router.get('/audit-history', adminController.getAuditHistory);

router.patch(
  '/farmers/:farmerId/approval',
  validatePositiveIntParam('farmerId'),
  validateRequest([
    { field: 'status', required: true, enum: ['APPROVED', 'REJECTED'] },
  ]),
  adminController.decideFarmerApproval
);

router.patch(
  '/products/:productId/approval',
  validatePositiveIntParam('productId'),
  validateRequest([
    { field: 'status', required: true, enum: ['APPROVED', 'REJECTED'] },
    { field: 'rejectionReason', required: false, type: 'string' },
  ]),
  adminController.decideProductApproval
);

router.patch(
  '/users/:userId/status',
  validatePositiveIntParam('userId'),
  validateRequest([{ field: 'status', required: true, enum: ['ACTIVE', 'PENDING', 'SUSPENDED'] }]),
  adminController.updateUserStatus
);

router.get('/deliveries', adminController.listDeliveries);

router.patch(
  '/deliveries/:orderId',
  validatePositiveIntParam('orderId'),
  validateRequest([
    { field: 'courierName', required: false, type: 'string', minLength: 2 },
    { field: 'estimatedDeliveryDate', required: false, type: 'string' },
    { field: 'notes', required: false, type: 'string' },
  ]),
  adminController.updateDelivery
);

module.exports = router;
