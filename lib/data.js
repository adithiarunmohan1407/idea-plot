'use strict';

const { AppError, body, json } = require('./http');
const { requireUser } = require('./auth');

const KEYS = ['profile', 'shortlist', 'recent', 'chat', 'aiProjects'];
const text = (value, max) => String(value == null ? '' : value).trim().slice(0, max);
const list = (value, max) => Array.isArray(value) ? value.slice(0, max) : [];
const ids = (value, max) => [...new Set(list(value, max).map(Number).filter(n => Number.isInteger(n) && n > 0 && n < 2_000_000_000))];

function profile(value) {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new AppError(400, 'DATA', 'Invalid profile.');
  return { name: text(value.name, 80), course: text(value.course, 100), year: text(value.year, 40), exp: text(value.exp, 40), domains: list(value.domains, 30).map(x => text(x, 100)).filter(Boolean) };
}
function chat(value) {
  return list(value, 60).filter(x => x && typeof x === 'object' && ['user', 'bot'].includes(x.who)).map(x => ({ who: x.who, text: text(x.text, 4000) }));
}
function project(value) {
  if (!value || typeof value !== 'object') return null;
  const id = Number(value.id);
  if (!Number.isInteger(id) || id <= 0 || id >= 2_000_000_000) return null;
  const stack = value.stack && typeof value.stack === 'object' && !Array.isArray(value.stack)
    ? Object.fromEntries(['frontend', 'backend', 'db', 'languages', 'frameworks', 'apis'].filter(k => k in value.stack).map(k => [k, text(value.stack[k], 400)]))
    : text(value.stack, 1000);
  const skills = Array.isArray(value.skills) ? list(value.skills, 40).map(x => text(x, 100)).filter(Boolean) : text(value.skills, 500);
  return {
    id, title: text(value.title, 120), domain: text(value.domain, 120), difficulty: ['Easy', 'Medium', 'Hard'].includes(value.difficulty) ? value.difficulty : 'Medium',
    tech: list(value.tech, 20).map(x => text(x, 80)).filter(Boolean), cx: Math.max(1, Math.min(5, Math.round(Number(value.cx) || 3))), icon: text(value.icon || value.emoji, 16).replace(/[<>"'&]/g, ''),
    desc: text(value.desc, 1000), problem: text(value.problem, 1000), objective: text(value.objective, 1000), realWorld: text(value.realWorld, 1000), stack, skills,
    ai: true, createdAt: Number(value.createdAt) || 0,
  };
}
function sanitize(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new AppError(400, 'DATA', 'Invalid data.');
  const patch = {};
  for (const key of KEYS) {
    if (!(key in input)) continue;
    if (key === 'profile') patch[key] = profile(input[key]);
    if (key === 'shortlist') patch[key] = ids(input[key], 500);
    if (key === 'recent') patch[key] = ids(input[key], 100);
    if (key === 'chat') patch[key] = chat(input[key]);
    if (key === 'aiProjects') patch[key] = list(input[key], 60).map(project).filter(Boolean);
  }
  if (!Object.keys(patch).length) throw new AppError(400, 'DATA', 'No supported data fields were supplied.');
  if (Buffer.byteLength(JSON.stringify(patch)) > 400 * 1024) throw new AppError(413, 'DATA_TOO_LARGE', 'Account data is too large.');
  return patch;
}

async function handle(db, req, res) {
  const user = await requireUser(db, req);
  if (req.method === 'GET') {
    const result = await db.query('SELECT data,updated_at FROM user_data WHERE user_id=$1', [user.id]);
    return json(res, 200, { data: result.rows[0]?.data || {}, updatedAt: result.rows[0]?.updated_at || null });
  }
  if (req.method === 'PATCH') {
    const patch = sanitize(await body(req));
    const result = await db.query(`INSERT INTO user_data(user_id,data,updated_at) VALUES ($1,$2::jsonb,now())
      ON CONFLICT (user_id) DO UPDATE SET data=user_data.data || EXCLUDED.data,updated_at=now() RETURNING data,updated_at`, [user.id, JSON.stringify(patch)]);
    return json(res, 200, { data: result.rows[0].data, updatedAt: result.rows[0].updated_at });
  }
  throw new AppError(405, 'METHOD', 'Use GET or PATCH.');
}

module.exports = { handle, sanitize };
