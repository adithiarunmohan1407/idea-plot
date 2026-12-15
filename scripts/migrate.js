'use strict';

const path = require('node:path');
try { if (typeof process.loadEnvFile === 'function') process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const db = require('../lib/db');
(async () => {
  try {
    if (!db.isConfigured()) throw new Error('Set DATABASE_URL (or POSTGRES_URL) in .env or your shell before running the migration.');
    await db.migrate();
    console.log('IDEA PLOT database schema is ready.');
  } catch (error) {
    console.error(error.code && error.code !== 'DB_CONFIG' ? `Migration failed (${error.code}). Check database access and permissions.` : error.message);
    process.exitCode = 1;
  } finally { await db.close(); }
})();
