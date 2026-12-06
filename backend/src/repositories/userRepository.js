const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

/**
 * Data access layer for USERS, ROLES, and ADDRESSES tables.
 */
async function findAllUsers({ role, status } = {}) {
  const conditions = [];
  const binds = {};

  if (role) {
    conditions.push('r.ROLE_NAME = :role');
    binds.role = role.toUpperCase();
  }
  if (status) {
    conditions.push('u.STATUS = :status');
    binds.status = status.toUpperCase();
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT u.USER_ID, u.FULL_NAME, u.EMAIL, u.PHONE, u.STATUS,
           r.ROLE_ID, r.ROLE_NAME, u.CREATED_AT, u.UPDATED_AT
    FROM USERS u
    JOIN ROLES r ON r.ROLE_ID = u.ROLE_ID
    ${whereClause}
    ORDER BY u.USER_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findUserById(userId) {
  const sql = `
    SELECT u.USER_ID, u.FULL_NAME, u.EMAIL, u.PHONE, u.STATUS,
           r.ROLE_ID, r.ROLE_NAME, u.CREATED_AT, u.UPDATED_AT
    FROM USERS u
    JOIN ROLES r ON r.ROLE_ID = u.ROLE_ID
    WHERE u.USER_ID = :userId
  `;
  const result = await executeQuery(sql, { userId });
  return result.rows[0] || null;
}

async function findUserByEmail(email) {
  const sql = `
    SELECT u.USER_ID, u.FULL_NAME, u.EMAIL, u.PHONE, u.PASSWORD_HASH, u.STATUS,
           r.ROLE_ID, r.ROLE_NAME
    FROM USERS u
    JOIN ROLES r ON r.ROLE_ID = u.ROLE_ID
    WHERE LOWER(u.EMAIL) = LOWER(:email)
  `;
  const result = await executeQuery(sql, { email });
  return result.rows[0] || null;
}

async function findRoleByName(roleName, connection = null) {
  const sql = `SELECT ROLE_ID, ROLE_NAME FROM ROLES WHERE ROLE_NAME = :roleName`;
  const result = connection
    ? await connection.execute(sql, { roleName: roleName.toUpperCase() })
    : await executeQuery(sql, { roleName: roleName.toUpperCase() });
  return result.rows[0] || null;
}

async function createUser({ roleId, fullName, email, phone, passwordHash, status = 'ACTIVE' }, connection = null) {
  const sql = `
    INSERT INTO USERS (ROLE_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, STATUS)
    VALUES (:roleId, :fullName, LOWER(:email), :phone, :passwordHash, :status)
    RETURNING USER_ID INTO :id
  `;
  const binds = {
    roleId,
    fullName,
    email,
    phone: phone || null,
    passwordHash,
    status,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  };

  const result = connection
    ? await connection.execute(sql, binds, { autoCommit: false })
    : await executeQuery(sql, binds);
  return getReturningId(result);
}

async function updateUserProfile(userId, { fullName, phone }) {
  const sql = `
    UPDATE USERS
    SET FULL_NAME = COALESCE(:fullName, FULL_NAME),
        PHONE     = COALESCE(:phone, PHONE)
    WHERE USER_ID = :userId
  `;
  const result = await executeQuery(sql, {
    userId,
    fullName: fullName ?? null,
    phone: phone ?? null,
  });
  return result.rowsAffected;
}

async function updateUserStatus(userId, status) {
  const sql = `UPDATE USERS SET STATUS = :status WHERE USER_ID = :userId`;
  const result = await executeQuery(sql, { userId, status: status.toUpperCase() });
  return result.rowsAffected;
}

async function updateUserPassword(userId, passwordHash) {
  const sql = `UPDATE USERS SET PASSWORD_HASH = :passwordHash WHERE USER_ID = :userId`;
  const result = await executeQuery(sql, { userId, passwordHash });
  return result.rowsAffected;
}

async function findAddressesByUserId(userId) {
  const sql = `
    SELECT ADDRESS_ID, USER_ID, LABEL, RECIPIENT_NAME, PHONE,
           STREET_LINE, CITY, POSTAL_CODE, COUNTRY, IS_DEFAULT, CREATED_AT
    FROM ADDRESSES
    WHERE USER_ID = :userId
    ORDER BY IS_DEFAULT DESC, ADDRESS_ID DESC
  `;
  const result = await executeQuery(sql, { userId });
  return result.rows;
}

async function createAddress({
  userId,
  label = 'Home',
  recipientName,
  phone,
  streetLine,
  city,
  postalCode,
  country = 'Bangladesh',
  isDefault = 0,
}) {
  const sql = `
    INSERT INTO ADDRESSES (
      USER_ID, LABEL, RECIPIENT_NAME, PHONE, STREET_LINE, CITY, POSTAL_CODE, COUNTRY, IS_DEFAULT
    ) VALUES (
      :userId, :label, :recipientName, :phone, :streetLine, :city, :postalCode, :country, :isDefault
    )
    RETURNING ADDRESS_ID INTO :id
  `;
  const result = await executeQuery(sql, {
    userId,
    label,
    recipientName,
    phone,
    streetLine,
    city,
    postalCode,
    country,
    isDefault: isDefault ? 1 : 0,
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  });
  return getReturningId(result);
}

module.exports = {
  findAllUsers,
  findUserById,
  findUserByEmail,
  findRoleByName,
  createUser,
  updateUserProfile,
  updateUserStatus,
  updateUserPassword,
  findAddressesByUserId,
  createAddress,
};
