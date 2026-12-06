const db = require('../src/config/db');

async function main() {
  try {
    await db.initPool();
    const health = await db.checkDatabaseHealth();
    console.log('Oracle Thin Mode connection test PASSED:');
    console.log(JSON.stringify(health, null, 2));

    const tablesResult = await db.executeQuery(
      `SELECT COUNT(*) AS TABLE_COUNT FROM USER_TABLES`
    );
    console.log('TAZIVO_APP table count:', tablesResult.rows[0].TABLE_COUNT);
    process.exitCode = 0;
  } catch (err) {
    console.error('Oracle Thin Mode connection test FAILED:', err);
    process.exitCode = 1;
  } finally {
    await db.closePool();
  }
}

main();
