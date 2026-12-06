const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for REVIEWS.
 */
async function findReviewsByProductId(productId) {
  const sql = `
    SELECT r.REVIEW_ID, r.PRODUCT_ID, r.CUSTOMER_ID, u.FULL_NAME AS CUSTOMER_NAME,
           r.ORDER_ID, r.RATING, r.COMMENT_TEXT, r.CREATED_AT
    FROM REVIEWS r
    JOIN USERS u ON u.USER_ID = r.CUSTOMER_ID
    WHERE r.PRODUCT_ID = :productId
    ORDER BY r.CREATED_AT DESC
  `;
  const result = await executeQuery(sql, { productId });
  return result.rows;
}

async function createReview({ productId, customerId, orderId, rating, commentText }) {
  const sql = `
    INSERT INTO REVIEWS (PRODUCT_ID, CUSTOMER_ID, ORDER_ID, RATING, COMMENT_TEXT)
    VALUES (:productId, :customerId, :orderId, :rating, :commentText)
    RETURNING REVIEW_ID INTO :id
  `;
  const result = await executeQuery(sql, {
    productId,
    customerId,
    orderId,
    rating,
    commentText: commentText || null,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  });
  return getReturningId(result);
}

async function findReviewById(reviewId) {
  const sql = `
    SELECT REVIEW_ID, PRODUCT_ID, CUSTOMER_ID, ORDER_ID, RATING, COMMENT_TEXT, CREATED_AT
    FROM REVIEWS
    WHERE REVIEW_ID = :reviewId
  `;
  const result = await executeQuery(sql, { reviewId });
  return result.rows[0] || null;
}

async function deleteReviewById(reviewId) {
  const sql = `DELETE FROM REVIEWS WHERE REVIEW_ID = :reviewId`;
  const result = await executeQuery(sql, { reviewId });
  return result.rowsAffected;
}

module.exports = {
  findReviewsByProductId,
  findReviewById,
  createReview,
  deleteReviewById,
};
