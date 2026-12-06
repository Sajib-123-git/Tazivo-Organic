const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');

let server;

async function startServer() {
  try {
    await db.initPool();
    const health = await db.checkDatabaseHealth();
    console.log(
      `[DB] Connected to Oracle (${health.details.CONTAINER_NAME}) as ${health.details.DB_USER} | Thin Mode: ${health.thinMode}`
    );

    server = app.listen(env.port, () => {
      console.log(`[Server] Tazivo Organic API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[Startup Error] Failed to initialize Oracle pool or start server:', err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Shutdown] Received ${signal}. Closing HTTP server and Oracle pool...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await db.closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
