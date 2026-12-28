import '../config/env.js';
import { ensureDatabaseAndTables, pool, seedInitialData } from '../config/db.js';

async function run() {
  try {
    const forceDemo = process.argv.includes('--force');
    await ensureDatabaseAndTables();
    await seedInitialData({ includeDemo: true, forceDemo });
    console.log('[seed] Done.');
  } catch (err) {
    console.error('[seed] Error:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();
