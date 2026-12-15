'use strict';

const database = require('./db');
const http = require('./http');
const auth = require('./auth');
const data = require('./data');
const ai = require('./ai');

function createApp(options = {}) {
  const db = options.db || database;
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || global.fetch;
  return async (req, res) => {
    http.headers(res);
    try {
      const path = http.pathOf(req);
      if (req.method === 'OPTIONS') {
        http.ensureSameOrigin(req);
        res.statusCode = 204;
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        if (req.headers.origin) res.setHeader('Access-Control-Allow-Origin', http.requestOrigin(req));
        return res.end();
      }
      if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) http.ensureSameOrigin(req);
      if (path === '/api/health' && req.method === 'GET') {
        if (typeof db.isConfigured === 'function' && !db.isConfigured()) return http.json(res, 503, { ok: false, database: 'not configured', gemini: Boolean(env.GEMINI_API_KEY), code: 'DB_CONFIG', error: 'Set DATABASE_URL and run the database migration.' });
        try {
          const result = await db.query("SELECT to_regclass('public.users') AS users, to_regclass('public.sessions') AS sessions, to_regclass('public.user_data') AS user_data, to_regclass('public.password_resets') AS password_resets, to_regclass('public.rate_limits') AS rate_limits");
          const migrated = Object.values(result.rows[0]).every(Boolean);
          return http.json(res, migrated ? 200 : 503, { ok: migrated, database: migrated ? 'ready' : 'migration required', gemini: Boolean(env.GEMINI_API_KEY), ...(migrated ? {} : { code: 'DB_MIGRATION', error: 'Run the database migration before using accounts.' }) });
        } catch { return http.json(res, 503, { ok: false, database: 'unavailable', gemini: Boolean(env.GEMINI_API_KEY), code: 'DB_UNAVAILABLE', error: 'Database is temporarily unavailable. Please try again.' }); }
      }
      if (path === '/api/chat') return await ai.handle(db, req, res, env, fetchImpl);
      if (path === '/api/data') return await data.handle(db, req, res);
      if (path.startsWith('/api/auth/')) return await auth.handle(db, req, res, path.slice('/api/auth/'.length), env, fetchImpl);
      return http.json(res, 404, { error: 'Endpoint not found.', code: 'NOT_FOUND' });
    } catch (error) { return http.error(res, error); }
  };
}

module.exports = { createApp };
