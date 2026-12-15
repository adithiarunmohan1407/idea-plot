'use strict';

const crypto = require('node:crypto');
const { AppError, ip } = require('./http');

function ipHash(req) { return crypto.createHash('sha256').update(ip(req)).digest('hex').slice(0, 24); }
function integer(env, name, fallback, min = 1, max = 1000) {
  const value = Number(env[name] || fallback);
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : fallback;
}

async function limit(db, key, maximum, seconds) {
  if (Math.random() < 0.01) await db.query('DELETE FROM rate_limits WHERE expires_at < now()').catch(() => {});
  const result = await db.query(
    `INSERT INTO rate_limits(key, count, expires_at) VALUES ($1, 1, now() + $2 * interval '1 second')
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.expires_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
       expires_at = CASE WHEN rate_limits.expires_at <= now() THEN now() + $2 * interval '1 second' ELSE rate_limits.expires_at END
     RETURNING count, expires_at`, [key, seconds]
  );
  const row = result.rows[0];
  if (row.count > maximum) {
    const retry = Math.max(1, Math.ceil((new Date(row.expires_at).getTime() - Date.now()) / 1000));
    throw new AppError(429, 'THROTTLE', 'Too many requests. Please wait and try again.', { retryAfter: retry });
  }
}

async function authLimit(db, req, action) {
  const rules = { register: [10, 3600], login: [20, 900], forgot: [5, 900], google: [20, 900], reset: [10, 900] };
  const [max, seconds] = rules[action] || [20, 900];
  await limit(db, `auth:${action}:ip:${ipHash(req)}`, max, seconds);
}

async function aiLimit(db, req, user, env) {
  const minute = integer(env, 'RATE_PER_MIN', 15, 1, 120);
  const daily = integer(env, 'AI_DAILY_LIMIT', 100, 1, 1000);
  const ipMinute = integer(env, 'AI_IP_PER_MIN', 60, 1, 300);
  const ipDaily = integer(env, 'AI_IP_DAILY_LIMIT', 500, 1, 5000);
  await limit(db, `ai:user:${user.id}:minute`, minute, 60);
  await limit(db, `ai:user:${user.id}:day`, daily, 86400);
  await limit(db, `ai:ip:${ipHash(req)}:minute`, ipMinute, 60);
  await limit(db, `ai:ip:${ipHash(req)}:day`, ipDaily, 86400);
}

module.exports = { integer, ipHash, authLimit, aiLimit };
