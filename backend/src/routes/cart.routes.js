const express = require('express');
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles, authorizeSelfOrAdmin } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('CUSTOMER', 'ADMIN'));

router.get('/:userId', validatePositiveIntParam('userId'), authorizeSelfOrAdmin('userId'), cartController.getCart);

router.post(
  '/:userId/items',
  validatePositiveIntParam('userId'),
  authorizeSelfOrAdmin('userId'),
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
  authorizeSelfOrAdmin('userId'),
  validateRequest([{ field: 'quantity', required: true, type: 'number', min: 0.01 }]),
  cartController.updateCartItem
);

router.delete(
  '/:userId/items/:productId',
  validatePositiveIntParam('userId'),
  validatePositiveIntParam('productId'),
  authorizeSelfOrAdmin('userId'),
  cartController.removeCartItem
);

router.delete(
  '/:userId',
  validatePositiveIntParam('userId'),
  authorizeSelfOrAdmin('userId'),
  cartController.clearCart
);

module.exports = router;
