const { executeQuery, getConnection, oracledb } = require('../config/db');
const { readRefCursor } = require('../utils/sqlHelpers');

/**
 * Data access layer for Admin dashboard KPIs, moderation queues, and Oracle reports.
 */
async function getDashboardStats() {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM USERS) AS TOTAL_USERS,
      (SELECT COUNT(*) FROM USERS u JOIN ROLES r ON r.ROLE_ID = u.ROLE_ID WHERE r.ROLE_NAME = 'CUSTOMER') AS TOTAL_CUSTOMERS,
      (SELECT COUNT(*) FROM FARMERS WHERE VERIFICATION_STATUS = 'PENDING') AS PENDING_FARMERS,
      (SELECT COUNT(*) FROM PRODUCTS WHERE APPROVAL_STATUS = 'PENDING') AS PENDING_PRODUCTS,
      (SELECT COUNT(*) FROM ORDERS) AS TOTAL_ORDERS,
      (SELECT NVL(SUM(TOTAL_AMOUNT), 0) FROM ORDERS WHERE ORDER_STATUS <> 'CANCELLED') AS GROSS_REVENUE,
      (SELECT COUNT(*) FROM VW_INVENTORY_HEALTH WHERE STOCK_STATUS IN ('LOW_STOCK', 'OUT_OF_STOCK')) AS LOW_STOCK_ALERTS,
      (SELECT COUNT(*) FROM COMPLAINTS WHERE STATUS IN ('OPEN', 'IN_REVIEW')) AS OPEN_COMPLAINTS
    FROM DUAL
  `;
  const result = await executeQuery(sql);
  return result.rows[0];
}

async function getPendingModerationQueue() {
  const farmersSql = `
    SELECT f.FARMER_ID, f.USER_ID, u.FULL_NAME, u.EMAIL, f.FARM_NAME,
           f.FARM_LOCATION, f.CERTIFICATION_NO, f.CREATED_AT
    FROM FARMERS f
    JOIN USERS u ON u.USER_ID = f.USER_ID
    WHERE f.VERIFICATION_STATUS = 'PENDING'
    ORDER BY f.CREATED_AT ASC
  `;

  const productsSql = `
    SELECT p.PRODUCT_ID, p.SKU, p.PRODUCT_NAME, p.PRICE, p.UNIT,
           c.CATEGORY_NAME, f.FARMER_ID, f.FARM_NAME, p.CREATED_AT
    FROM PRODUCTS p
    JOIN CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
    JOIN FARMERS f    ON f.FARMER_ID   = p.FARMER_ID
    WHERE p.APPROVAL_STATUS = 'PENDING'
    ORDER BY p.CREATED_AT ASC
  `;

  const [farmersRes, productsRes] = await Promise.all([
    executeQuery(farmersSql),
    executeQuery(productsSql),
  ]);

  return {
    pendingFarmers: farmersRes.rows,
    pendingProducts: productsRes.rows,
  };
}

async function getSalesReport({ startDate, endDate } = {}) {
  let connection;
  try {
    connection = await getConnection();
    const result = await connection.execute(
      `BEGIN
         SP_GET_SALES_REPORT(
           p_start_date => TO_DATE(:startDate, 'YYYY-MM-DD'),
           p_end_date   => TO_DATE(:endDate, 'YYYY-MM-DD'),
           p_cursor     => :cursor
         );
       END;`,
      {
        startDate: startDate || null,
        endDate: endDate || null,
        cursor: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
      }
    );

    const dailySales = await readRefCursor(result.outBinds.cursor);
    const [farmerSales, categorySales] = await Promise.all([
      connection.execute(`SELECT * FROM VW_FARMER_SALES_REPORT ORDER BY GROSS_REVENUE DESC`),
      connection.execute(`SELECT * FROM VW_CATEGORY_SALES_SUMMARY ORDER BY CATEGORY_REVENUE DESC`),
    ]);

    return {
      dailySales,
      farmerSales: farmerSales.rows,
      categorySales: categorySales.rows,
    };
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

async function findAllDeliveries({ status } = {}) {
  const binds = {};
  const whereClause = status ? 'WHERE d.DELIVERY_STATUS = :status' : '';
  if (status) {
    binds.status = status.toUpperCase();
  }
  const sql = `
    SELECT d.DELIVERY_ID, d.ORDER_ID, o.ORDER_NUMBER, u.FULL_NAME AS CUSTOMER_NAME,
           o.SHIPPING_SNAPSHOT, d.TRACKING_CODE, d.DELIVERY_STATUS, d.COURIER_NAME,
           d.ESTIMATED_DELIVERY_DATE, d.DISPATCHED_AT, d.DELIVERED_AT, d.NOTES, d.UPDATED_AT
    FROM DELIVERIES d
    JOIN ORDERS o ON o.ORDER_ID = d.ORDER_ID
    JOIN USERS u  ON u.USER_ID  = o.CUSTOMER_ID
    ${whereClause}
    ORDER BY d.DELIVERY_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function updateDeliveryMetadata(orderId, { courierName, estimatedDeliveryDate, adminUserId, notes }) {
  const sql = `
    UPDATE DELIVERIES
    SET COURIER_NAME            = COALESCE(:courierName, COURIER_NAME),
        ESTIMATED_DELIVERY_DATE = COALESCE(TO_DATE(:estimatedDeliveryDate, 'YYYY-MM-DD'), ESTIMATED_DELIVERY_DATE),
        UPDATED_BY              = :adminUserId,
        NOTES                   = COALESCE(:notes, NOTES)
    WHERE ORDER_ID = :orderId
  `;
  const result = await executeQuery(sql, {
    orderId,
    courierName: courierName ?? null,
    estimatedDeliveryDate: estimatedDeliveryDate || null,
    adminUserId,
    notes: notes ?? null,
  });
  return result.rowsAffected;
}

module.exports = {
  getDashboardStats,
  getPendingModerationQueue,
  getSalesReport,
  findAllDeliveries,
  updateDeliveryMetadata,
};
