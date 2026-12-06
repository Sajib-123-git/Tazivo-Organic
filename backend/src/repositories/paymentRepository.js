const { executeQuery } = require('../config/db');

/**
 * Data access layer for PAYMENTS.
 */
async function findAllPayments({ status } = {}) {
  const binds = {};
  const whereClause = status ? 'WHERE p.PAYMENT_STATUS = :status' : '';
  if (status) {
    binds.status = status.toUpperCase();
  }

  const sql = `
    SELECT p.PAYMENT_ID, p.ORDER_ID, o.ORDER_NUMBER, o.CUSTOMER_ID, u.FULL_NAME AS CUSTOMER_NAME,
           p.PAYMENT_METHOD, p.AMOUNT, p.PAYMENT_STATUS, p.TRANSACTION_REF,
           p.PAID_AT, p.CREATED_AT, p.UPDATED_AT
    FROM PAYMENTS p
    JOIN ORDERS o ON o.ORDER_ID = p.ORDER_ID
    JOIN USERS u  ON u.USER_ID  = o.CUSTOMER_ID
    ${whereClause}
    ORDER BY p.PAYMENT_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findPaymentByOrderId(orderId) {
  const sql = `
    SELECT p.PAYMENT_ID, p.ORDER_ID, o.ORDER_NUMBER, p.PAYMENT_METHOD,
           p.AMOUNT, p.PAYMENT_STATUS, p.TRANSACTION_REF, p.PAID_AT,
           p.CREATED_AT, p.UPDATED_AT
    FROM PAYMENTS p
    JOIN ORDERS o ON o.ORDER_ID = p.ORDER_ID
    WHERE p.ORDER_ID = :orderId
  `;
  const result = await executeQuery(sql, { orderId });
  return result.rows[0] || null;
}

async function updatePaymentStatus(orderId, { paymentStatus, transactionRef }) {
  const upperStatus = paymentStatus.toUpperCase();
  const sql = `
    UPDATE PAYMENTS
    SET PAYMENT_STATUS  = :paymentStatus,
        TRANSACTION_REF = COALESCE(:transactionRef, TRANSACTION_REF),
        PAID_AT         = CASE WHEN :paymentStatus = 'PAID' AND PAID_AT IS NULL THEN SYSTIMESTAMP ELSE PAID_AT END
    WHERE ORDER_ID = :orderId
  `;
  const result = await executeQuery(sql, {
    orderId,
    paymentStatus: upperStatus,
    transactionRef: transactionRef || null,
  });
  return result.rowsAffected;
}

module.exports = {
  findAllPayments,
  findPaymentByOrderId,
  updatePaymentStatus,
};
