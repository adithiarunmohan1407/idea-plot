'use strict';

class AppError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function headers(res) {
  for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value);
  res.setHeader('Cache-Control', 'no-store');
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
  return res;
}

function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
  return res;
}

function error(res, err) {
  if (err instanceof AppError) {
    if (err.extra.retryAfter) res.setHeader('Retry-After', String(err.extra.retryAfter));
    return json(res, err.status, { error: err.message, code: err.code });
  }
  if (err && (err.code === '42P01' || err.code === '42703')) {
    return json(res, 503, { error: 'Database is not initialized. Run the database migration.', code: 'DB_MIGRATION' });
  }
  if (err && ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', '28P01', '57P03'].includes(err.code)) {
    return json(res, 503, { error: 'Database is temporarily unavailable. Please try again.', code: 'DB_UNAVAILABLE' });
  }
  // Never serialize an arbitrary error: it can contain provider responses or connection strings.
  console.error('IDEA PLOT request failed:', err && err.code ? String(err.code) : 'unexpected');
  return json(res, 500, { error: 'Something went wrong. Please try again.', code: 'SERVER_ERROR' });
}

function pathOf(req) {
  try { return new URL(req.url || '/', 'http://local').pathname.replace(/\/$/, '') || '/'; }
  catch { return '/'; }
}

function requestOrigin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || (req.socket && req.socket.encrypted ? 'https' : 'http')).split(',')[0].trim();
  if (!/^[a-zA-Z0-9.:[\]-]+$/.test(host) || !['http', 'https'].includes(proto)) return 'http://localhost';
  return `${proto}://${host}`;
}

function publicOrigin(req, env) {
  if (env.APP_URL) {
    try {
      const url = new URL(env.APP_URL);
      if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.origin;
    } catch { /* invalid APP_URL is treated as not configured */ }
  }
  const origin = requestOrigin(req);
  const host = new URL(origin).hostname;
  if (['localhost', '127.0.0.1', '[::1]', '::1'].includes(host)) return origin;
  return null;
}

function ensureSameOrigin(req) {
  const origin = req.headers.origin;
  if (req.headers['sec-fetch-site'] === 'cross-site') throw new AppError(403, 'ORIGIN', 'Cross-site requests are not allowed.');
  if (origin && origin !== requestOrigin(req)) throw new AppError(403, 'ORIGIN', 'Cross-site requests are not allowed.');
}

function cookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); } catch { return ''; }
    }
  }
  return '';
}

function setCookie(req, res, name, value, maxAge) {
  const secure = requestOrigin(req).startsWith('https:');
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  const current = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [...(current ? (Array.isArray(current) ? current : [current]) : []), parts.join('; ')]);
}

async function body(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body) > 512 * 1024) throw new AppError(413, 'BODY_TOO_LARGE', 'Request is too large.');
      try { return JSON.parse(req.body); } catch { throw new AppError(400, 'JSON', 'Invalid JSON.'); }
    }
    return req.body;
  }
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new AppError(415, 'JSON', 'Send JSON with Content-Type: application/json.');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 512 * 1024) throw new AppError(413, 'BODY_TOO_LARGE', 'Request is too large.');
    chunks.push(chunk);
  }
  if (!size) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new AppError(400, 'JSON', 'Invalid JSON.'); }
}

function ip(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || (req.socket && req.socket.remoteAddress) || 'unknown';
}

module.exports = { AppError, headers, json, redirect, error, pathOf, requestOrigin, publicOrigin, ensureSameOrigin, cookie, setCookie, body, ip };
