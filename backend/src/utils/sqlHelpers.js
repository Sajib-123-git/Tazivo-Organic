/**
 * Helper utilities for Oracle node-oracledb bind results and REF CURSORs.
 */

/**
 * Drain all rows from an Oracle SYS_REFCURSOR and close the cursor safely.
 * @param {import('oracledb').ResultSet} resultSet
 */
async function readRefCursor(resultSet) {
  if (!resultSet) return [];
  try {
    const rows = [];
    let batch;
    do {
      batch = await resultSet.getRows(100);
      if (batch.length > 0) {
        rows.push(...batch);
      }
    } while (batch.length > 0);
    return rows;
  } finally {
    await resultSet.close();
  }
}

/**
 * Extract the single returned scalar ID from an Oracle RETURNING ... INTO :id bind.
 */
function getReturningId(result, bindKey = 'id') {
  const val = result?.outBinds?.[bindKey];
  return Array.isArray(val) ? val[0] : val;
}

module.exports = {
  readRefCursor,
  getReturningId,
};
