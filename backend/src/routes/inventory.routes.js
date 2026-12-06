const express = require('express');
const inventoryController = require('../controllers/inventoryController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', inventoryController.listInventoryHealth);
router.get('/logs', inventoryController.listStockLogs);
router.get('/:productId', validatePositiveIntParam('productId'), inventoryController.getProductInventory);

router.post(
  '/:productId/restock',
  validatePositiveIntParam('productId'),
  validateRequest([
    { field: 'addQty', required: true, type: 'number', min: 0.01 },
    { field: 'actorUserId', required: false, type: 'integer', min: 1 },
    { field: 'notes', required: false, type: 'string' },
  ]),
  inventoryController.restockProduct
);

module.exports = router;
