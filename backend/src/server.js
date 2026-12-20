import app from './app.js';
import { checkDb } from './config/db.js';
import { env } from './config/env.js';

if (!process.env.VERCEL) {
  try {
    await checkDb();
  } catch (err) {
    console.error(`❌ Cannot connect to MySQL at ${env.DB_HOST}:${env.DB_PORT} (db "${env.DB_NAME}"): ${err.message}`);
    console.error('   → Start MySQL (XAMPP), then run: npm run db:init && npm run seed');
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`✅ API running on http://localhost:${env.PORT}/api/v1  (${env.NODE_ENV})`);
  });
}

export default app;