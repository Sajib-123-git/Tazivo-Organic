const express = require('express');
const complaintController = require('../controllers/complaintController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', complaintController.listComplaints);

router.post(
  '/',
  authorizeRoles('CUSTOMER', 'FARMER'),
  validateRequest([
    { field: 'subject', required: true, type: 'string', minLength: 4 },
    { field: 'description', required: true, type: 'string', minLength: 8 },
    { field: 'orderId', required: false, type: 'integer', min: 1 },
    { field: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH'] },
  ]),
  complaintController.createComplaint
);

router.patch(
  '/:id',
  authorizeRoles('ADMIN'),
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'status', required: true, enum: ['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'] },
    { field: 'adminResponse', required: false, type: 'string' },
  ]),
  complaintController.updateComplaint
);

module.exports = router;
