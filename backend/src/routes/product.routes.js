const express = require('express');
const productController = require('../controllers/productController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', productController.listProducts);
router.get('/:id', validatePositiveIntParam('id'), productController.getProductById);

router.post(
  '/',
  validateRequest([
    { field: 'farmerId', required: true, type: 'integer', min: 1 },
    { field: 'categoryId', required: true, type: 'integer', min: 1 },
    { field: 'productName', required: true, type: 'string', minLength: 2 },
    { field: 'sku', required: true, type: 'string', minLength: 3 },
    { field: 'unit', required: true, type: 'string', minLength: 1 },
    { field: 'price', required: true, type: 'number', min: 0.01 },
    { field: 'initialStock', required: false, type: 'number', min: 0 },
    { field: 'reorderLevel', required: false, type: 'number', min: 0 },
  ]),
  productController.createProduct
);

router.patch(
  '/:id',
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'price', required: false, type: 'number', min: 0.01 },
    { field: 'productName', required: false, type: 'string', minLength: 2 },
  ]),
  productController.updateProduct
);

module.exports = router;
