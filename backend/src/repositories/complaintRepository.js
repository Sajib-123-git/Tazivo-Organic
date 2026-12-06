const { executeQuery, oracledb } = require('../config/db');
const { getReturningId } = require('../utils/sqlHelpers');

async function findComplaints({ userId, status, priority, search } = {}) {
  const conditions = [];
  const binds = {};

  if (userId) {
    conditions.push('c.USER_ID = :userId');
    binds.userId = Number(userId);
  }
  if (status) {
    conditions.push('c.STATUS = :status');
    binds.status = status.toUpperCase();
  }
  if (priority) {
    conditions.push('c.PRIORITY = :priority');
    binds.priority = priority.toUpperCase();
  }
  if (search) {
    conditions.push(
      `(LOWER(c.SUBJECT) LIKE LOWER(:search) OR LOWER(u.FULL_NAME) LIKE LOWER(:search) OR LOWER(NVL(o.ORDER_NUMBER, '')) LIKE LOWER(:search))`
    );
    binds.search = `%${search.trim()}%`;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT c.COMPLAINT_ID, c.USER_ID, u.FULL_NAME AS REPORTER_NAME, u.EMAIL AS REPORTER_EMAIL,
           r.ROLE_NAME AS REPORTER_ROLE, c.ORDER_ID, o.ORDER_NUMBER,
           c.SUBJECT, c.DESCRIPTION, c.PRIORITY, c.STATUS, c.ADMIN_RESPONSE,
           c.RESOLVED_BY, c.RESOLVED_AT, c.CREATED_AT, c.UPDATED_AT
    FROM COMPLAINTS c
    JOIN USERS u ON u.USER_ID = c.USER_ID
    JOIN ROLES r ON r.ROLE_ID = u.ROLE_ID
    LEFT JOIN ORDERS o ON o.ORDER_ID = c.ORDER_ID
    ${whereClause}
    ORDER BY c.COMPLAINT_ID DESC
  `;
  const result = await executeQuery(sql, binds);
  return result.rows;
}

async function findComplaintById(complaintId) {
  const sql = `
    SELECT c.COMPLAINT_ID, c.USER_ID, u.FULL_NAME AS REPORTER_NAME, u.EMAIL AS REPORTER_EMAIL,
           c.ORDER_ID, o.ORDER_NUMBER, c.SUBJECT, c.DESCRIPTION, c.PRIORITY, c.STATUS,
           c.ADMIN_RESPONSE, c.RESOLVED_BY, c.RESOLVED_AT, c.CREATED_AT, c.UPDATED_AT
    FROM COMPLAINTS c
    JOIN USERS u ON u.USER_ID = c.USER_ID
    LEFT JOIN ORDERS o ON o.ORDER_ID = c.ORDER_ID
    WHERE c.COMPLAINT_ID = :complaintId
  `;
  const result = await executeQuery(sql, { complaintId });
  return result.rows[0] || null;
}

async function createComplaint({ userId, orderId = null, subject, description, priority = 'MEDIUM' }) {
  const sql = `
    INSERT INTO COMPLAINTS (USER_ID, ORDER_ID, SUBJECT, DESCRIPTION, PRIORITY, STATUS)
    VALUES (:userId, :orderId, :subject, :description, :priority, 'OPEN')
    RETURNING COMPLAINT_ID INTO :id
  `;
  const result = await executeQuery(sql, {
    userId,
    orderId: orderId || null,
    subject: subject.trim(),
    description: description.trim(),
    priority: priority.toUpperCase(),
    id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
  });
  return getReturningId(result);
}

async function updateComplaintResolution(complaintId, { status, adminResponse, adminUserId }) {
  const upperStatus = status.toUpperCase();
  const isResolved = upperStatus === 'RESOLVED' || upperStatus === 'CLOSED';
  const sql = `
    UPDATE COMPLAINTS
    SET STATUS         = :status,
        ADMIN_RESPONSE = COALESCE(:adminResponse, ADMIN_RESPONSE),
        RESOLVED_BY    = CASE WHEN :isResolved = 1 THEN :adminUserId ELSE RESOLVED_BY END,
        RESOLVED_AT    = CASE WHEN :isResolved = 1 AND RESOLVED_AT IS NULL THEN SYSTIMESTAMP ELSE RESOLVED_AT END
    WHERE COMPLAINT_ID = :complaintId
  `;
  const result = await executeQuery(sql, {
    complaintId,
    status: upperStatus,
    adminResponse: adminResponse ?? null,
    isResolved: isResolved ? 1 : 0,
    adminUserId,
  });
  return result.rowsAffected;
}

module.exports = {
  findComplaints,
  findComplaintById,
  createComplaint,
  updateComplaintResolution,
};
