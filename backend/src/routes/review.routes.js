const express = require('express');
const reviewController = require('../controllers/reviewController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/product/:productId', validatePositiveIntParam('productId'), reviewController.listProductReviews);

router.post(
  '/',
  authenticate,
  authorizeRoles('CUSTOMER'),
  validateRequest([
    { field: 'productId', required: true, type: 'integer', min: 1 },
    { field: 'orderId', required: true, type: 'integer', min: 1 },
    { field: 'rating', required: true, type: 'integer', min: 1, max: 5 },
    { field: 'commentText', required: false, type: 'string' },
  ]),
  reviewController.createReview
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('CUSTOMER', 'ADMIN'),
  validatePositiveIntParam('id'),
  reviewController.deleteReview
);

module.exports = router;
