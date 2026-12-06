const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for FARMERS.
 */
async function findAllFarmers({ verificationStatus } = {}) {
  const binds = {};
  const whereClause = verificationStatus
    ? 'WHERE f.VERIFICATION_STATUS = :verificationStatus'
    : '';
  if (verificationStatus) {
    binds.verificationStatus = verificationStatus.toUpperCase();
  }

  const sql = `
    SELECT f.FARMER_ID, f.USER_ID, u.FULL_NAME AS OWNER_NAME, u.EMAIL AS OWNER_EMAIL,
           f.FARM_NAME, f.FARM_LOCATION, f.CERTIFICATION_NO, f.CERTIFICATION_BODY,
           f.BIO, f.VERIFICATION_STATUS, f.VERIFIED_BY, f.VERIFIED_AT, f.CREATED_AT
    FROM FARMERS f
    JOIN USERS u ON u.USER_ID = f.USER_ID
    ${whereClause}
    ORDER BY f.FARMER_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findFarmerById(farmerId) {
  const sql = `
    SELECT f.FARMER_ID, f.USER_ID, u.FULL_NAME AS OWNER_NAME, u.EMAIL AS OWNER_EMAIL,
           u.PHONE AS OWNER_PHONE, f.FARM_NAME, f.FARM_LOCATION, f.CERTIFICATION_NO,
           f.CERTIFICATION_BODY, f.BIO, f.VERIFICATION_STATUS, f.VERIFIED_BY,
           f.VERIFIED_AT, f.CREATED_AT, f.UPDATED_AT,
           FN_GET_FARMER_REVENUE(f.FARMER_ID) AS GROSS_REVENUE
    FROM FARMERS f
    JOIN USERS u ON u.USER_ID = f.USER_ID
    WHERE f.FARMER_ID = :farmerId
  `;
  const result = await executeQuery(sql, { farmerId });
  return result.rows[0] || null;
}

async function findFarmerByUserId(userId) {
  const sql = `
    SELECT FARMER_ID, USER_ID, FARM_NAME, FARM_LOCATION, CERTIFICATION_NO,
           CERTIFICATION_BODY, BIO, VERIFICATION_STATUS, VERIFIED_AT, CREATED_AT
    FROM FARMERS
    WHERE USER_ID = :userId
  `;
  const result = await executeQuery(sql, { userId });
  return result.rows[0] || null;
}

async function createFarmer(
  { userId, farmName, farmLocation, certificationNo, certificationBody, bio },
  connection = null
) {
  const sql = `
    INSERT INTO FARMERS (
      USER_ID, FARM_NAME, FARM_LOCATION, CERTIFICATION_NO, CERTIFICATION_BODY, BIO, VERIFICATION_STATUS
    ) VALUES (
      :userId, :farmName, :farmLocation, :certificationNo, :certificationBody, :bio, 'PENDING'
    )
    RETURNING FARMER_ID INTO :id
  `;
  const binds = {
    userId,
    farmName,
    farmLocation,
    certificationNo: certificationNo || null,
    certificationBody: certificationBody || null,
    bio: bio || null,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };
  const result = connection
    ? await connection.execute(sql, binds, { autoCommit: false })
    : await executeQuery(sql, binds);
  return getReturningId(result);
}

async function updateFarmer(farmerId, { farmName, farmLocation, certificationNo, certificationBody, bio }) {
  const sql = `
    UPDATE FARMERS
    SET FARM_NAME          = COALESCE(:farmName, FARM_NAME),
        FARM_LOCATION      = COALESCE(:farmLocation, FARM_LOCATION),
        CERTIFICATION_NO   = COALESCE(:certificationNo, CERTIFICATION_NO),
        CERTIFICATION_BODY = COALESCE(:certificationBody, CERTIFICATION_BODY),
        BIO                = COALESCE(:bio, BIO)
    WHERE FARMER_ID = :farmerId
  `;
  const result = await executeQuery(sql, {
    farmerId,
    farmName: farmName ?? null,
    farmLocation: farmLocation ?? null,
    certificationNo: certificationNo ?? null,
    certificationBody: certificationBody ?? null,
    bio: bio ?? null,
  });
  return result.rowsAffected;
}

async function updateFarmerApproval(farmerId, { status, adminUserId }) {
  const sql = `
    UPDATE FARMERS
    SET VERIFICATION_STATUS = :status,
        VERIFIED_BY         = :adminUserId,
        VERIFIED_AT         = SYSTIMESTAMP
    WHERE FARMER_ID = :farmerId
  `;
  const result = await executeQuery(sql, {
    farmerId,
    status: status.toUpperCase(),
    adminUserId,
  });
  return result.rowsAffected;
}

async function getFarmerDashboardStats(farmerId) {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM PRODUCTS WHERE FARMER_ID = :farmerId) AS TOTAL_PRODUCTS,
      (SELECT COUNT(*) FROM PRODUCTS WHERE FARMER_ID = :farmerId AND APPROVAL_STATUS = 'APPROVED') AS APPROVED_PRODUCTS,
      (SELECT COUNT(*) FROM PRODUCTS WHERE FARMER_ID = :farmerId AND APPROVAL_STATUS = 'PENDING') AS PENDING_PRODUCTS,
      (SELECT COUNT(*) FROM PRODUCTS WHERE FARMER_ID = :farmerId AND APPROVAL_STATUS = 'REJECTED') AS REJECTED_PRODUCTS,
      (SELECT COUNT(*) FROM INVENTORY i JOIN PRODUCTS p ON p.PRODUCT_ID = i.PRODUCT_ID
        WHERE p.FARMER_ID = :farmerId AND i.QUANTITY_AVAILABLE <= i.REORDER_LEVEL) AS LOW_STOCK_COUNT,
      (SELECT COUNT(DISTINCT oi.ORDER_ID) FROM ORDER_ITEMS oi WHERE oi.FARMER_ID = :farmerId) AS TOTAL_ORDERS,
      FN_GET_FARMER_REVENUE(:farmerId) AS GROSS_REVENUE
    FROM DUAL
  `;
  const result = await executeQuery(sql, { farmerId });
  return result.rows[0];
}

async function findFarmerSalesHistory(farmerId) {
  const sql = `
    SELECT oi.ORDER_ITEM_ID, oi.ORDER_ID, o.ORDER_NUMBER, o.ORDER_STATUS,
           o.CREATED_AT AS ORDER_DATE, p.PRODUCT_ID, p.PRODUCT_NAME, p.SKU, p.UNIT,
           oi.QUANTITY, oi.UNIT_PRICE, oi.LINE_TOTAL,
           pay.PAYMENT_METHOD, pay.PAYMENT_STATUS
    FROM ORDER_ITEMS oi
    JOIN ORDERS o    ON o.ORDER_ID    = oi.ORDER_ID
    JOIN PRODUCTS p  ON p.PRODUCT_ID  = oi.PRODUCT_ID
    LEFT JOIN PAYMENTS pay ON pay.ORDER_ID = o.ORDER_ID
    WHERE oi.FARMER_ID = :farmerId
    ORDER BY o.CREATED_AT DESC, oi.ORDER_ITEM_ID DESC
  `;
  const result = await executeQuery(sql, { farmerId });
  return result.rows;
}

module.exports = {
  findAllFarmers,
  findFarmerById,
  findFarmerByUserId,
  createFarmer,
  updateFarmer,
  updateFarmerApproval,
  getFarmerDashboardStats,
  findFarmerSalesHistory,
};
