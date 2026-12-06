const express = require('express');
const farmerController = require('../controllers/farmerController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', farmerController.listFarmers);
router.get('/:id', validatePositiveIntParam('id'), farmerController.getFarmerById);

router.post(
  '/',
  validateRequest([
    { field: 'userId', required: true, type: 'integer', min: 1 },
    { field: 'farmName', required: true, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: true, type: 'string', minLength: 2 },
  ]),
  farmerController.createFarmer
);

router.patch(
  '/:id',
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'farmName', required: false, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: false, type: 'string', minLength: 2 },
  ]),
  farmerController.updateFarmer
);

module.exports = router;
