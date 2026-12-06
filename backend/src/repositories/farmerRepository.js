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

async function createFarmer({
  userId,
  farmName,
  farmLocation,
  certificationNo,
  certificationBody,
  bio,
}) {
  const sql = `
    INSERT INTO FARMERS (
      USER_ID, FARM_NAME, FARM_LOCATION, CERTIFICATION_NO, CERTIFICATION_BODY, BIO, VERIFICATION_STATUS
    ) VALUES (
      :userId, :farmName, :farmLocation, :certificationNo, :certificationBody, :bio, 'PENDING'
    )
    RETURNING FARMER_ID INTO :id
  `;
  const result = await executeQuery(sql, {
    userId,
    farmName,
    farmLocation,
    certificationNo: certificationNo || null,
    certificationBody: certificationBody || null,
    bio: bio || null,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  });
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

module.exports = {
  findAllFarmers,
  findFarmerById,
  createFarmer,
  updateFarmer,
  updateFarmerApproval,
};
