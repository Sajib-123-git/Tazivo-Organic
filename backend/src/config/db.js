const oracledb = require('oracledb');
const env = require('./env');

// Return rows as plain JS objects ({ COLUMN_NAME: value }) and fetch CLOBs as strings
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB];

let pool = null;

/**
 * Initialize the node-oracledb Thin Mode connection pool.
 * Thin Mode works purely in JavaScript without Oracle Instant Client binaries.
 */
async function initPool() {
  if (pool) {
    return pool;
  }

  pool = await oracledb.createPool({
    user: env.db.user,
    password: env.db.password,
    connectString: env.db.connectString,
    poolMin: env.db.poolMin,
    poolMax: env.db.poolMax,
    poolIncrement: env.db.poolIncrement,
    poolAlias: 'tazivoPool',
  });

  return pool;
}

/**
 * Borrow a connection from the active pool.
 */
async function getConnection() {
  if (!pool) {
    await initPool();
  }
  return pool.getConnection();
}

/**
 * Execute a single parameterized SQL statement safely and close the connection.
 * @param {string} sql - Parameterized Oracle SQL using :bind variables
 * @param {object|Array} binds - Bind values
 * @param {object} options - node-oracledb execute options
 */
async function executeQuery(sql, binds = {}, options = {}) {
  let connection;
  try {
    connection = await getConnection();
    const result = await connection.execute(sql, binds, {
      autoCommit: true,
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      ...options,
    });
    return result;
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

/**
 * Execute multiple SQL / PL-SQL operations inside a single atomic transaction.
 * Automatically commits on success or rolls back on any error.
 * @param {(connection: import('oracledb').Connection) => Promise<any>} callback
 */
async function withTransaction(callback) {
  let connection;
  try {
    connection = await getConnection();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed:', rollbackErr.message);
      }
    }
    throw err;
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

/**
 * Verify live Oracle Database Free 26ai connectivity.
 */
async function checkDatabaseHealth() {
  const result = await executeQuery(
    `SELECT
       1 AS OK,
       USER AS DB_USER,
       SYS_CONTEXT('USERENV', 'CON_NAME') AS CONTAINER_NAME,
       SYSTIMESTAMP AS SERVER_TIME
     FROM DUAL`
  );
  return {
    connected: true,
    thinMode: oracledb.thin,
    driverVersion: oracledb.versionString,
    details: result.rows[0],
  };
}

/**
 * Gracefully drain and close the Oracle connection pool on shutdown.
 */
async function closePool() {
  if (pool) {
    await pool.close(10);
    pool = null;
  }
}

module.exports = {
  oracledb,
  initPool,
  getConnection,
  executeQuery,
  withTransaction,
  checkDatabaseHealth,
  closePool,
};
