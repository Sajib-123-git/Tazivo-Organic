const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for persistent CARTS and CART_ITEMS.
 */
async function ensureCartForUser(userId, connection = null) {
  const findSql = `SELECT CART_ID FROM CARTS WHERE USER_ID = :userId`;
  const existing = connection
    ? await connection.execute(findSql, { userId })
    : await executeQuery(findSql, { userId });

  if (existing.rows.length > 0) {
    return existing.rows[0].CART_ID;
  }

  const insertSql = `INSERT INTO CARTS (USER_ID) VALUES (:userId) RETURNING CART_ID INTO :id`;
  const binds = {
    userId,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };
  const created = connection
    ? await connection.execute(insertSql, binds, { autoCommit: false })
    : await executeQuery(insertSql, binds);
  return getReturningId(created);
}

async function getCartDetailsByUserId(userId) {
  const itemsSql = `
    SELECT ci.CART_ITEM_ID, ci.CART_ID, ci.PRODUCT_ID, p.PRODUCT_NAME, p.SKU,
           p.UNIT, p.PRICE, ci.QUANTITY, ROUND(ci.QUANTITY * p.PRICE, 2) AS LINE_TOTAL,
           i.QUANTITY_AVAILABLE, p.IMAGE_URL, f.FARM_NAME
    FROM CARTS c
    JOIN CART_ITEMS ci ON ci.CART_ID   = c.CART_ID
    JOIN PRODUCTS p    ON p.PRODUCT_ID = ci.PRODUCT_ID
    JOIN INVENTORY i   ON i.PRODUCT_ID = p.PRODUCT_ID
    JOIN FARMERS f     ON f.FARMER_ID  = p.FARMER_ID
    WHERE c.USER_ID = :userId
    ORDER BY ci.ADDED_AT DESC
  `;
  const totalSql = `SELECT FN_CALC_CART_TOTAL(:userId) AS CART_SUBTOTAL FROM DUAL`;

  const [itemsRes, totalRes] = await Promise.all([
    executeQuery(itemsSql, { userId }),
    executeQuery(totalSql, { userId }),
  ]);

  return {
    userId,
    items: itemsRes.rows,
    subtotal: totalRes.rows[0]?.CART_SUBTOTAL || 0,
  };
}

async function upsertCartItem({ cartId, productId, quantity }) {
  const sql = `
    MERGE INTO CART_ITEMS ci
    USING (SELECT :cartId AS CART_ID, :productId AS PRODUCT_ID, :quantity AS QUANTITY FROM DUAL) src
    ON (ci.CART_ID = src.CART_ID AND ci.PRODUCT_ID = src.PRODUCT_ID)
    WHEN MATCHED THEN
      UPDATE SET ci.QUANTITY = ci.QUANTITY + src.QUANTITY
    WHEN NOT MATCHED THEN
      INSERT (CART_ID, PRODUCT_ID, QUANTITY) VALUES (src.CART_ID, src.PRODUCT_ID, src.QUANTITY)
  `;
  await executeQuery(sql, { cartId, productId, quantity });
}

async function setCartItemQuantity({ cartId, productId, quantity }) {
  const sql = `
    UPDATE CART_ITEMS
    SET QUANTITY = :quantity
    WHERE CART_ID = :cartId AND PRODUCT_ID = :productId
  `;
  const result = await executeQuery(sql, { cartId, productId, quantity });
  return result.rowsAffected;
}

async function removeCartItem({ cartId, productId }) {
  const sql = `DELETE FROM CART_ITEMS WHERE CART_ID = :cartId AND PRODUCT_ID = :productId`;
  const result = await executeQuery(sql, { cartId, productId });
  return result.rowsAffected;
}

async function clearCart(cartId) {
  const sql = `DELETE FROM CART_ITEMS WHERE CART_ID = :cartId`;
  const result = await executeQuery(sql, { cartId });
  return result.rowsAffected;
}

module.exports = {
  ensureCartForUser,
  getCartDetailsByUserId,
  upsertCartItem,
  setCartItemQuantity,
  removeCartItem,
  clearCart,
};
