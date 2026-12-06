const { executeQuery } = require('../config/db');

/**
 * Data access layer for INVENTORY and STOCK_LOGS.
 */
async function findInventoryHealth({ status, farmerId } = {}) {
  const conditions = [];
  const binds = {};
  if (status) {
    conditions.push('v.STOCK_STATUS = :status');
    binds.status = status.toUpperCase();
  }
  if (farmerId) {
    conditions.push('p.FARMER_ID = :farmerId');
    binds.farmerId = Number(farmerId);
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT v.PRODUCT_ID, v.SKU, v.PRODUCT_NAME, v.CATEGORY_NAME, v.FARM_NAME,
           p.FARMER_ID, v.QUANTITY_AVAILABLE, v.RESERVED_QUANTITY, v.REORDER_LEVEL,
           v.STOCK_STATUS, v.LAST_RESTOCKED_AT, v.UPDATED_AT
    FROM VW_INVENTORY_HEALTH v
    JOIN PRODUCTS p ON p.PRODUCT_ID = v.PRODUCT_ID
    ${whereClause}
    ORDER BY v.QUANTITY_AVAILABLE ASC, v.PRODUCT_ID ASC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findInventoryByProductId(productId) {
  const sql = `
    SELECT PRODUCT_ID, SKU, PRODUCT_NAME, CATEGORY_NAME, FARM_NAME,
           QUANTITY_AVAILABLE, RESERVED_QUANTITY, REORDER_LEVEL,
           STOCK_STATUS, LAST_RESTOCKED_AT, UPDATED_AT
    FROM VW_INVENTORY_HEALTH
    WHERE PRODUCT_ID = :productId
  `;
  const result = await executeQuery(sql, { productId });
  return result.rows[0] || null;
}

async function restockProduct({ productId, addQty, actorUserId, notes }) {
  const sql = `
    BEGIN
      SP_RESTOCK_PRODUCT(
        p_product_id    => :productId,
        p_add_qty       => :addQty,
        p_actor_user_id => :actorUserId,
        p_notes         => :notes
      );
    END;
  `;
  await executeQuery(sql, {
    productId,
    addQty,
    actorUserId: actorUserId || null,
    notes: notes || 'Restocked via API',
  });
}

async function findStockLogs({ productId, farmerId, limit = 50 } = {}) {
  const conditions = [];
  const binds = { limit: Number(limit) };
  if (productId) {
    conditions.push('sl.PRODUCT_ID = :productId');
    binds.productId = Number(productId);
  }
  if (farmerId) {
    conditions.push('p.FARMER_ID = :farmerId');
    binds.farmerId = Number(farmerId);
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT sl.LOG_ID, sl.PRODUCT_ID, p.SKU, p.PRODUCT_NAME,
           sl.CHANGE_TYPE, sl.PREVIOUS_QTY, sl.QUANTITY_DELTA, sl.NEW_QTY,
           sl.REFERENCE_ORDER_ID, o.ORDER_NUMBER,
           sl.CHANGED_BY, u.FULL_NAME AS CHANGED_BY_NAME,
           sl.NOTES, sl.CREATED_AT
    FROM STOCK_LOGS sl
    JOIN PRODUCTS p ON p.PRODUCT_ID = sl.PRODUCT_ID
    LEFT JOIN ORDERS o ON o.ORDER_ID = sl.REFERENCE_ORDER_ID
    LEFT JOIN USERS u  ON u.USER_ID  = sl.CHANGED_BY
    ${whereClause}
    ORDER BY sl.LOG_ID DESC
    FETCH FIRST :limit ROWS ONLY
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

module.exports = {
  findInventoryHealth,
  findInventoryByProductId,
  restockProduct,
  findStockLogs,
};
