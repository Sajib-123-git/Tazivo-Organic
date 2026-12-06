const express = require('express');
const adminController = require('../controllers/adminController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/dashboard', adminController.getDashboard);
router.get('/approvals/pending', adminController.getPendingApprovals);
router.get('/reports/sales', adminController.getSalesReport);

router.patch(
  '/farmers/:farmerId/approval',
  validatePositiveIntParam('farmerId'),
  validateRequest([
    { field: 'status', required: true, enum: ['APPROVED', 'REJECTED'] },
    { field: 'adminUserId', required: true, type: 'integer', min: 1 },
  ]),
  adminController.decideFarmerApproval
);

router.patch(
  '/products/:productId/approval',
  validatePositiveIntParam('productId'),
  validateRequest([
    { field: 'status', required: true, enum: ['APPROVED', 'REJECTED'] },
    { field: 'adminUserId', required: true, type: 'integer', min: 1 },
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

module.exports = router;
