const express = require('express');
const reviewController = require('../controllers/reviewController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/product/:productId', validatePositiveIntParam('productId'), reviewController.listProductReviews);

router.post(
  '/',
  validateRequest([
    { field: 'productId', required: true, type: 'integer', min: 1 },
    { field: 'customerId', required: true, type: 'integer', min: 1 },
    { field: 'orderId', required: true, type: 'integer', min: 1 },
    { field: 'rating', required: true, type: 'integer', min: 1, max: 5 },
    { field: 'commentText', required: false, type: 'string' },
  ]),
  reviewController.createReview
);

router.delete('/:id', validatePositiveIntParam('id'), reviewController.deleteReview);

module.exports = router;
