const app = require('./app');
const { config, validateConfig } = require('./src/config');
const { connectDB, disconnectDB } = require('./src/config/db');
const { User } = require('./src/models');
const { ensureBootstrapAdmin } = require('./src/helpers/seeder');
const { ROLES } = require('./src/config/constants');

async function startServer() {
  try {
    console.log('[Server] Initializing AguaVita Backend (Supabase)...');

    validateConfig();

    await connectDB();
    await ensureBootstrapAdmin();

    const adminCount = await User.countByRole(ROLES.OWNER);
    if (adminCount === 0) {
      console.warn('[Server] Warning: No administrator account exists in database. Configure BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD or run "npm run seed".');
    }

    const server = app.listen(config.port, () => {
      console.log(`[Server] AguaVita API listening on port ${config.port} (${config.nodeEnv})`);
      console.log(`[Server] Health check: http://localhost:${config.port}${require('./src/config/constants').API_PREFIX}/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Initiating graceful shutdown...`);
      server.close(async () => {
        console.log('[Server] HTTP server closed.');
        await disconnectDB();
        process.exit(0);
      });

      setTimeout(() => {
        console.error('[Server] Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('[Server] Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
