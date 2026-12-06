const AppError = require('../utils/AppError');
const reviewRepo = require('../repositories/reviewRepository');
const productRepo = require('../repositories/productRepository');

async function listProductReviews(productId) {
  const product = await productRepo.findProductById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  return reviewRepo.findReviewsByProductId(productId);
}

async function createReview(payload) {
  const reviewId = await reviewRepo.createReview(payload);
  const reviews = await reviewRepo.findReviewsByProductId(payload.productId);
  return reviews.find((r) => r.REVIEW_ID === reviewId) || reviews[0];
}

async function getReviewById(reviewId) {
  const review = await reviewRepo.findReviewById(reviewId);
  if (!review) {
    throw new AppError('Review not found', 404);
  }
  return review;
}

async function deleteReview(reviewId) {
  const affected = await reviewRepo.deleteReviewById(reviewId);
  if (!affected) {
    throw new AppError('Review not found', 404);
  }
}

module.exports = {
  listProductReviews,
  getReviewById,
  createReview,
  deleteReview,
};
