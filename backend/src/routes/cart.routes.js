const express = require('express');
const cartController = require('../controllers/cartController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/:userId', validatePositiveIntParam('userId'), cartController.getCart);

router.post(
  '/:userId/items',
  validatePositiveIntParam('userId'),
  validateRequest([
    { field: 'productId', required: true, type: 'integer', min: 1 },
    { field: 'quantity', required: true, type: 'number', min: 0.01 },
  ]),
  cartController.addCartItem
);

router.put(
  '/:userId/items/:productId',
  validatePositiveIntParam('userId'),
  validatePositiveIntParam('productId'),
  validateRequest([{ field: 'quantity', required: true, type: 'number', min: 0.01 }]),
  cartController.updateCartItem
);

router.delete(
  '/:userId/items/:productId',
  validatePositiveIntParam('userId'),
  validatePositiveIntParam('productId'),
  cartController.removeCartItem
);

router.delete('/:userId', validatePositiveIntParam('userId'), cartController.clearCart);

module.exports = router;
