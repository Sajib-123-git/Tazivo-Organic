const express = require('express');
const farmerController = require('../controllers/farmerController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', farmerController.listFarmers);
router.get('/me/dashboard', authenticate, authorizeRoles('FARMER'), farmerController.getMyDashboard);
router.get('/me/sales', authenticate, authorizeRoles('FARMER'), farmerController.getMySalesHistory);
router.get('/:id', validatePositiveIntParam('id'), farmerController.getFarmerById);

router.post(
  '/',
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  validateRequest([
    { field: 'userId', required: false, type: 'integer', min: 1 },
    { field: 'farmName', required: true, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: true, type: 'string', minLength: 2 },
  ]),
  farmerController.createFarmer
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'farmName', required: false, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: false, type: 'string', minLength: 2 },
  ]),
  farmerController.updateFarmer
);

module.exports = router;
