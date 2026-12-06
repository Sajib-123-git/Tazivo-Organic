const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const reviewService = require('../services/reviewService');

const listProductReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listProductReviews(Number(req.params.productId));
  sendSuccess(res, { data: reviews });
});

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview({
    ...req.body,
    customerId: req.user.userId,
  });
  sendSuccess(res, { statusCode: 201, message: 'Review submitted', data: review });
});

const deleteReview = asyncHandler(async (req, res) => {
  const reviewId = Number(req.params.id);
  const existing = await reviewService.getReviewById(reviewId);

  if (req.user.role === 'CUSTOMER' && existing.CUSTOMER_ID !== req.user.userId) {
    throw new AppError('Forbidden: cannot delete another customer review', 403);
  }

  await reviewService.deleteReview(reviewId);
  sendSuccess(res, { message: 'Review deleted' });
});

module.exports = {
  listProductReviews,
  createReview,
  deleteReview,
};
