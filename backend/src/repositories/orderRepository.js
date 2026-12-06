const { executeQuery, oracledb } = require('../config/db');

/**
 * Data access layer for ORDERS, ORDER_ITEMS, and DELIVERIES.
 */
async function placeOrderViaProcedure({
  customerId,
  addressId,
  paymentMethod,
  deliveryFee = 60,
  notes = null,
}) {
  const sql = `
    BEGIN
      SP_PLACE_ORDER(
        p_customer_id    => :customerId,
        p_address_id     => :addressId,
        p_payment_method => :paymentMethod,
        p_delivery_fee   => :deliveryFee,
        p_notes          => :notes,
        p_order_id       => :orderId,
        p_order_number   => :orderNumber
      );
    END;
  `;

  const result = await executeQuery(sql, {
    customerId,
    addressId,
    paymentMethod,
    deliveryFee,
    notes,
    orderId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    orderNumber: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 60 },
  });

  return {
    orderId: result.outBinds.orderId,
    orderNumber: result.outBinds.orderNumber,
  };
}

async function findOrders({ customerId, status } = {}) {
  const conditions = [];
  const binds = {};

  if (customerId) {
    conditions.push('CUSTOMER_ID = :customerId');
    binds.customerId = Number(customerId);
  }
  if (status) {
    conditions.push('ORDER_STATUS = :status');
    binds.status = status.toUpperCase();
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT ORDER_ID, ORDER_NUMBER, CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL,
           SUBTOTAL_AMOUNT, DELIVERY_FEE, TOTAL_AMOUNT, ORDER_STATUS,
           PAYMENT_METHOD, PAYMENT_STATUS, TRANSACTION_REF,
           TRACKING_CODE, DELIVERY_STATUS, ESTIMATED_DELIVERY_DATE,
           ITEM_COUNT, CREATED_AT
    FROM VW_ORDER_SUMMARY
    ${whereClause}
    ORDER BY ORDER_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findOrderById(orderId) {
  const headerSql = `
    SELECT o.ORDER_ID, o.ORDER_NUMBER, o.CUSTOMER_ID, u.FULL_NAME AS CUSTOMER_NAME,
           u.EMAIL AS CUSTOMER_EMAIL, o.SHIPPING_ADDRESS_ID, o.SHIPPING_SNAPSHOT,
           o.SUBTOTAL_AMOUNT, o.DELIVERY_FEE, o.TOTAL_AMOUNT, o.ORDER_STATUS,
           o.STOCK_DEDUCTED, o.NOTES, o.CREATED_AT, o.UPDATED_AT,
           pay.PAYMENT_ID, pay.PAYMENT_METHOD, pay.PAYMENT_STATUS, pay.TRANSACTION_REF, pay.PAID_AT,
           d.DELIVERY_ID, d.TRACKING_CODE, d.DELIVERY_STATUS, d.COURIER_NAME,
           d.ESTIMATED_DELIVERY_DATE, d.DISPATCHED_AT, d.DELIVERED_AT
    FROM ORDERS o
    JOIN USERS u        ON u.USER_ID    = o.CUSTOMER_ID
    LEFT JOIN PAYMENTS pay ON pay.ORDER_ID = o.ORDER_ID
    LEFT JOIN DELIVERIES d ON d.ORDER_ID   = o.ORDER_ID
    WHERE o.ORDER_ID = :orderId
  `;

  const itemsSql = `
    SELECT oi.ORDER_ITEM_ID, oi.ORDER_ID, oi.PRODUCT_ID, p.PRODUCT_NAME, p.SKU, p.UNIT,
           oi.FARMER_ID, f.FARM_NAME, oi.QUANTITY, oi.UNIT_PRICE, oi.LINE_TOTAL
    FROM ORDER_ITEMS oi
    JOIN PRODUCTS p ON p.PRODUCT_ID = oi.PRODUCT_ID
    JOIN FARMERS f  ON f.FARMER_ID  = oi.FARMER_ID
    WHERE oi.ORDER_ID = :orderId
    ORDER BY oi.ORDER_ITEM_ID ASC
  `;

  const [headerRes, itemsRes] = await Promise.all([
    executeQuery(headerSql, { orderId }),
    executeQuery(itemsSql, { orderId }),
  ]);

  if (!headerRes.rows[0]) {
    return null;
  }

  return {
    ...headerRes.rows[0],
    items: itemsRes.rows,
  };
}

async function cancelOrderViaProcedure({ orderId, actorUserId, reason }) {
  const sql = `
    BEGIN
      SP_CANCEL_ORDER(
        p_order_id      => :orderId,
        p_actor_user_id => :actorUserId,
        p_reason        => :reason
      );
    END;
  `;
  await executeQuery(sql, {
    orderId,
    actorUserId: actorUserId || null,
    reason: reason || 'Cancelled via API',
  });
}

async function updateDeliveryStatusViaProcedure({ orderId, newStatus, actorUserId, notes }) {
  const sql = `
    BEGIN
      SP_UPDATE_DELIVERY_STATUS(
        p_order_id      => :orderId,
        p_new_status    => :newStatus,
        p_actor_user_id => :actorUserId,
        p_notes         => :notes
      );
    END;
  `;
  await executeQuery(sql, {
    orderId,
    newStatus: newStatus.toUpperCase(),
    actorUserId: actorUserId || null,
    notes: notes || null,
  });
}

module.exports = {
  placeOrderViaProcedure,
  findOrders,
  findOrderById,
  cancelOrderViaProcedure,
  updateDeliveryStatusViaProcedure,
};
