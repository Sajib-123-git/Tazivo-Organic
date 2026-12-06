const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, optionalAuthenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadProductImage } = require('../middleware/uploadMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/upload-image',
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  uploadProductImage.single('image'),
  productController.uploadImage
);

router.get(
  '/',
  optionalAuthenticate,
  validateRequest([
    { location: 'query', field: 'categoryId', required: false, type: 'integer', min: 1 },
    { location: 'query', field: 'farmerId', required: false, type: 'integer', min: 1 },
    { location: 'query', field: 'minPrice', required: false, type: 'number', min: 0 },
    { location: 'query', field: 'maxPrice', required: false, type: 'number', min: 0 },
    { location: 'query', field: 'limit', required: false, type: 'integer', min: 1, max: 100 },
    { location: 'query', field: 'offset', required: false, type: 'integer', min: 0 },
  ]),
  productController.listProducts
);
router.get('/:id', optionalAuthenticate, validatePositiveIntParam('id'), productController.getProductById);

router.post(
  '/',
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  validateRequest([
    { field: 'farmerId', required: false, type: 'integer', min: 1 },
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
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'price', required: false, type: 'number', min: 0.01 },
    { field: 'productName', required: false, type: 'string', minLength: 2 },
  ]),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('FARMER', 'ADMIN'),
  validatePositiveIntParam('id'),
  productController.deleteProduct
);

module.exports = router;
