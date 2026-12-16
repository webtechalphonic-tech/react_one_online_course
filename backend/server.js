require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedPlatformData } = require('./utils/seeder');
const { ensureInitialSuperAdmin } = require('./utils/provisionSuperAdmin');
const { syncCourseExpiries } = require('./services/expiryService');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    const dbInfo = await connectDB();
    await seedPlatformData({ forceReset: false });
    await ensureInitialSuperAdmin({
      forceProvisionFromEnv: process.env.SYNC_INITIAL_SUPER_ADMIN === 'true',
    });

    // Periodic course expiry check every 30 minutes
    setInterval(() => {
      syncCourseExpiries().catch(() => {});
    }, 30 * 60 * 1000);

    app.listen(PORT, () => {
      console.log(
        `[EduPro API] Server running on http://localhost:${PORT} (DB mode: ${dbInfo.mode})`
      );
    });
  } catch (err) {
    console.error('[EduPro API] Startup failed:', err);
    process.exit(1);
  }
}

startServer();
