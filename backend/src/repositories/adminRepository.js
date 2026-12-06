const { executeQuery, getConnection, oracledb } = require('../config/db');
const { readRefCursor } = require('../utils/sqlHelpers');

/**
 * Data access layer for Admin dashboard KPIs, moderation queues, and Oracle reports.
 */
async function getDashboardStats() {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM USERS) AS TOTAL_USERS,
      (SELECT COUNT(*) FROM FARMERS WHERE VERIFICATION_STATUS = 'PENDING') AS PENDING_FARMERS,
      (SELECT COUNT(*) FROM PRODUCTS WHERE APPROVAL_STATUS = 'PENDING') AS PENDING_PRODUCTS,
      (SELECT COUNT(*) FROM ORDERS) AS TOTAL_ORDERS,
      (SELECT NVL(SUM(TOTAL_AMOUNT), 0) FROM ORDERS WHERE ORDER_STATUS <> 'CANCELLED') AS GROSS_REVENUE,
      (SELECT COUNT(*) FROM VW_INVENTORY_HEALTH WHERE STOCK_STATUS IN ('LOW_STOCK', 'OUT_OF_STOCK')) AS LOW_STOCK_ALERTS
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

module.exports = {
  getDashboardStats,
  getPendingModerationQueue,
  getSalesReport,
};
