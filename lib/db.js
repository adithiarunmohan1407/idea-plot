'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');
const { AppError } = require('./http');

let pool;

function connectionString() { return process.env.DATABASE_URL || process.env.POSTGRES_URL || ''; }
function isConfigured() { return Boolean(connectionString()); }

function getPool() {
  if (!isConfigured()) throw new AppError(503, 'DB_CONFIG', 'Database is not configured. Set DATABASE_URL in Vercel and run the migration.');
  if (!pool) {
    let url;
    try { url = new URL(connectionString()); } catch { throw new AppError(503, 'DB_CONFIG', 'DATABASE_URL is invalid. Check the value in Vercel.'); }
    const local = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname);
    const mode = url.searchParams.get('sslmode');
    const ssl = mode === 'disable' || local ? false : { rejectUnauthorized: true };
    pool = new Pool({ connectionString: connectionString(), ssl, max: 1, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000, allowExitOnIdle: true });
    pool.on('error', () => { /* A stale pooled connection is retried on the next request. */ });
  }
  return pool;
}

function query(text, values) { return getPool().query(text, values); }
function connect() { return getPool().connect(); }
async function close() { if (pool) { await pool.end(); pool = null; } }

async function transaction(db, fn) {
  if (typeof db.transaction === 'function') return db.transaction(fn);
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

async function migrate(db = module.exports) {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  if (typeof db.exec === 'function') return db.exec(sql);
  return db.query(sql);
}

module.exports = { isConfigured, query, connect, close, transaction, migrate };
