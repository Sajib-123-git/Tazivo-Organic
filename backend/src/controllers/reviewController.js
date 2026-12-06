const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const reviewService = require('../services/reviewService');

const listProductReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listProductReviews(Number(req.params.productId));
  sendSuccess(res, { data: reviews });
});

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Review submitted', data: review });
});

const deleteReview = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(Number(req.params.id));
  sendSuccess(res, { message: 'Review deleted' });
});

module.exports = {
  listProductReviews,
  createReview,
  deleteReview,
};
