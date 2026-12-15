'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { AppError, body, cookie, setCookie, redirect, publicOrigin, json } = require('./http');
const { transaction } = require('./db');
const { authLimit } = require('./rate-limit');

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'ip_session';
const OAUTH_COOKIE = 'ip_oauth';
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const DUMMY_SALT = '0'.repeat(32);
const DUMMY_HASH = '0'.repeat(128);

function normalizeEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AppError(400, 'EMAIL', 'Enter a valid email address.');
  return email;
}
function nameOf(value) {
  const name = String(value || '').trim();
  if (!name || name.length > 80) throw new AppError(400, 'NAME', 'Enter a name between 1 and 80 characters.');
  return name;
}
function passwordOf(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) throw new AppError(400, 'PASSWORD', 'Use a password between 8 and 128 characters.');
  return value;
}
function token() { return crypto.randomBytes(32).toString('base64url'); }
function hash(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
function safeUser(user) { return { id: user.id, name: user.name, email: user.email, provider: user.provider, emailVerified: Boolean(user.email_verified) }; }

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$32768$${salt}$${derived.toString('hex')}`;
}
async function verifyPassword(password, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : [];
  const valid = parts.length === 4 && parts[0] === 'scrypt' && parts[1] === '32768' && /^[a-f0-9]{32}$/.test(parts[2]) && /^[a-f0-9]{128}$/.test(parts[3]);
  const salt = valid ? parts[2] : DUMMY_SALT;
  const expected = Buffer.from(valid ? parts[3] : DUMMY_HASH, 'hex');
  const actual = await scrypt(password, salt, 64, SCRYPT);
  return crypto.timingSafeEqual(actual, expected) && valid;
}

async function createSession(db, req, res, user, remember = true) {
  const raw = token();
  const seconds = remember ? 30 * 86400 : 86400;
  await db.query('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2,now() + $3 * interval \'1 second\')', [hash(raw), user.id, seconds]);
  setCookie(req, res, COOKIE, raw, remember ? seconds : undefined);
}

async function userFromCookie(db, req) {
  const raw = cookie(req, COOKIE);
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
  const result = await db.query(`SELECT u.id,u.name,u.email,u.provider,u.email_verified FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()`, [hash(raw)]);
  return result.rows[0] || null;
}

async function requireUser(db, req) {
  const user = await userFromCookie(db, req);
  if (!user) throw new AppError(401, 'AUTH', 'Please log in to continue.');
  return user;
}

async function register(db, req, res) {
  const input = await body(req);
  const email = normalizeEmail(input.email);
  const name = nameOf(input.name);
  const password = passwordOf(input.password);
  await authLimit(db, req, 'register');
  const passwordHash = await hashPassword(password);
  let user;
  try {
    const result = await db.query('INSERT INTO users(name,email,password_hash,provider) VALUES ($1,$2,$3,\'password\') RETURNING id,name,email,provider,email_verified', [name, email, passwordHash]);
    user = result.rows[0];
  } catch (error) {
    if (error.code === '23505') throw new AppError(409, 'EXISTS', 'An account already exists for this email. Please log in.');
    throw error;
  }
  await createSession(db, req, res, user, true);
  return json(res, 201, { user: safeUser(user) });
}

async function login(db, req, res) {
  const input = await body(req);
  const email = normalizeEmail(input.email);
  if (typeof input.password !== 'string' || input.password.length > 128 || !input.password) throw new AppError(400, 'PASSWORD', 'Enter your password.');
  await authLimit(db, req, 'login');
  const result = await db.query('SELECT id,name,email,password_hash,provider,email_verified FROM users WHERE email=$1', [email]);
  const user = result.rows[0];
  const valid = await verifyPassword(input.password, user && user.password_hash);
  if (!user || !valid) throw new AppError(401, 'INVALID_LOGIN', 'Email or password is incorrect. If this account was created before the database update, register once on the updated site.');
  await createSession(db, req, res, user, input.remember !== false);
  return json(res, 200, { user: safeUser(user) });
}

async function logout(db, req, res) {
  const raw = cookie(req, COOKIE);
  setCookie(req, res, COOKIE, '', 0);
  if (raw && /^[A-Za-z0-9_-]{43}$/.test(raw)) await db.query('DELETE FROM sessions WHERE token_hash=$1', [hash(raw)]);
  return json(res, 200, { ok: true });
}

async function sendResetEmail(fetchImpl, env, to, link) {
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject: 'Reset your IDEA PLOT password', text: `Reset your IDEA PLOT password using this link (valid for 30 minutes):\n\n${link}\n\nIf you did not request this, ignore this email.` }),
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new AppError(503, 'EMAIL_UNAVAILABLE', 'Password reset email could not be sent. Please contact the site administrator.');
}

async function forgot(db, req, res, env, fetchImpl) {
  const input = await body(req);
  const email = normalizeEmail(input.email);
  await authLimit(db, req, 'forgot');
  const origin = publicOrigin(req, env);
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !origin) throw new AppError(503, 'RESET_UNAVAILABLE', 'Password reset email is not configured. Please contact the site administrator.');
  const result = await db.query('SELECT id FROM users WHERE email=$1 AND password_hash IS NOT NULL', [email]);
  if (result.rows[0]) {
    const raw = token();
    await transaction(db, async (client) => {
      await client.query('DELETE FROM password_resets WHERE user_id=$1', [result.rows[0].id]);
      await client.query("INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES ($1,$2,now() + interval '30 minutes')", [hash(raw), result.rows[0].id]);
    });
    try { await sendResetEmail(fetchImpl, env, email, `${origin}/?reset=${raw}`); }
    catch (error) { if (error instanceof AppError) throw error; throw new AppError(503, 'EMAIL_UNAVAILABLE', 'Password reset email could not be sent. Please contact the site administrator.'); }
  }
  return json(res, 200, { message: 'If an eligible account exists, a reset link has been sent.' });
}

async function reset(db, req, res) {
  const input = await body(req);
  const raw = String(input.token || '');
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) throw new AppError(400, 'RESET_TOKEN', 'This reset link is invalid or expired. Request a new one.');
  const password = passwordOf(input.password);
  await authLimit(db, req, 'reset');
  const passwordHash = await hashPassword(password);
  await transaction(db, async (client) => {
    const result = await client.query('UPDATE password_resets SET used_at=now() WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING user_id', [hash(raw)]);
    if (!result.rows[0]) throw new AppError(400, 'RESET_TOKEN', 'This reset link is invalid or expired. Request a new one.');
    const id = result.rows[0].user_id;
    await client.query('UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2', [passwordHash, id]);
    await client.query('DELETE FROM sessions WHERE user_id=$1', [id]);
    await client.query('DELETE FROM password_resets WHERE user_id=$1 AND token_hash<>$2', [id, hash(raw)]);
  });
  setCookie(req, res, COOKIE, '', 0);
  return json(res, 200, { message: 'Password updated. Please log in again.' });
}

function oauthOrigin(req, env) { return publicOrigin(req, env); }
function oauthRedirect(origin) { return `${origin}/api/auth/google/callback`; }
function oauthError(res, code) { return redirect(res, `/?auth_error=${encodeURIComponent(code)}`); }

async function googleStart(db, req, res, env) {
  const origin = oauthOrigin(req, env);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !origin) return oauthError(res, 'google_unavailable');
  await authLimit(db, req, 'google');
  const state = token();
  const verifier = token();
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  setCookie(req, res, OAUTH_COOKIE, `${state}.${verifier}`, 600);
  const params = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: oauthRedirect(origin), response_type: 'code', scope: 'openid email profile', state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' });
  return redirect(res, `https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

async function googleCallback(db, req, res, env, fetchImpl) {
  const stored = cookie(req, OAUTH_COOKIE);
  setCookie(req, res, OAUTH_COOKIE, '', 0);
  const url = new URL(req.url || '/', 'http://local');
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  const [expected, verifier] = stored.split('.');
  if (!expected || !verifier || !/^[A-Za-z0-9_-]{43}$/.test(state) || !/^[A-Za-z0-9_-]{43}$/.test(expected) || !/^[A-Za-z0-9_-]{43}$/.test(verifier) || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expected)) || !code) return oauthError(res, 'google_state');
  const origin = oauthOrigin(req, env);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !origin) return oauthError(res, 'google_unavailable');
  try {
    const tokenResponse = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: oauthRedirect(origin), grant_type: 'authorization_code', code_verifier: verifier }), signal: AbortSignal.timeout(7000) });
    if (!tokenResponse.ok) return oauthError(res, 'google_failed');
    const tokens = await tokenResponse.json();
    if (!tokens.access_token) return oauthError(res, 'google_failed');
    const infoResponse = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` }, signal: AbortSignal.timeout(7000) });
    if (!infoResponse.ok) return oauthError(res, 'google_failed');
    const info = await infoResponse.json();
    if (info.email_verified !== true || !info.sub || !info.email) return oauthError(res, 'google_unverified');
    const email = normalizeEmail(info.email);
    let user = (await db.query('SELECT id,name,email,provider,email_verified,google_sub FROM users WHERE google_sub=$1', [info.sub])).rows[0];
    if (!user) {
      const existing = (await db.query('SELECT id,name,email,provider,email_verified,google_sub FROM users WHERE email=$1', [email])).rows[0];
      if (existing) return oauthError(res, 'google_existing_password');
      try {
        user = (await db.query("INSERT INTO users(name,email,google_sub,provider,email_verified) VALUES ($1,$2,$3,'google',true) RETURNING id,name,email,provider,email_verified,google_sub", [nameOf(info.name || email.split('@')[0]), email, info.sub])).rows[0];
      } catch (error) {
        if (error.code === '23505') return oauthError(res, 'google_existing_password');
        throw error;
      }
    }
    await createSession(db, req, res, user, true);
    return redirect(res, '/');
  } catch (error) {
    if (error instanceof AppError) return oauthError(res, 'google_failed');
    console.error('Google OAuth failed:', error && error.code ? String(error.code) : 'unexpected');
    return oauthError(res, 'google_failed');
  }
}

async function handle(db, req, res, action, env, fetchImpl) {
  if (action === 'me' && req.method === 'GET') {
    const user = await userFromCookie(db, req);
    if (!user) return json(res, 401, { error: 'Please log in to continue.', code: 'AUTH' });
    return json(res, 200, { user: safeUser(user) });
  }
  if (action === 'register' && req.method === 'POST') return register(db, req, res);
  if (action === 'login' && req.method === 'POST') return login(db, req, res);
  if (action === 'logout' && req.method === 'POST') return logout(db, req, res);
  if (action === 'forgot-password' && req.method === 'POST') return forgot(db, req, res, env, fetchImpl);
  if (action === 'reset-password' && req.method === 'POST') return reset(db, req, res);
  if (action === 'google' && req.method === 'GET') return googleStart(db, req, res, env);
  if (action === 'google/callback' && req.method === 'GET') return googleCallback(db, req, res, env, fetchImpl);
  throw new AppError(404, 'NOT_FOUND', 'Endpoint not found.');
}

module.exports = { handle, requireUser, normalizeEmail, hashPassword, verifyPassword };
