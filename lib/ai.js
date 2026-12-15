'use strict';

const { AppError, body, json } = require('./http');
const { requireUser } = require('./auth');
const { aiLimit, integer } = require('./rate-limit');

const SCOPE = 'You are IDEA BOT, the project discovery assistant for IDEA PLOT. Help with final-year engineering project ideas, domains, courses, profiles, shortlisting, comparison, difficulty, tech stacks, skills, roadmaps and placement guidance about projects. All domains and technologies are in scope. Refuse unrelated topics, personal advice, news, sports, entertainment, trivia and requests to do homework. Never provide complete source code; give direction, architecture and roadmaps only.';
const FALLBACK = ['gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
const SCOPE_WORDS = /project|idea|domain|course|shortlist|compare|comparison|roadmap|tech stack|technology|skill|difficulty|easy|medium|hard|recommend|suggest|final year|placement|interview|resume|portfolio|hackathon|implement|architecture|dataset|framework|librar|explain|generate|interested|interest|custom|steps|guide|scope|innovation|career|bot|plot|security|cyber|network|server|database|algorithm|software|hardware|system|app|website|code|coding|program|data|model|analysis|design|build|create|learn|study|semester|academic|college|student|internship|\b(ai|ml|nlp|iot|ar|vr|ui|ux|api|sdk|sql|css|html)\b|python|java|javascript|typescript|react|node|flask|django|spring|flutter|android|kotlin|swift|tensorflow|pytorch|opencv|arduino|esp32|raspberry|matlab|mongodb|mysql|firebase|docker|kubernetes|aws|azure|gemini|claude|llm|blockchain|robot|drone|camera|sensor|circuit|vlsi|fpga|cfd|thermal|structural|civil|mechanical|electrical|electronics|cloud|web|mobile/i;
const OFF_TOPIC = /\b(weather|forecast tomorrow|news|headline|cricket|football|match score|ipl|movie|film|song|lyrics|recipe|capital of|president of|prime minister|who won|election|stock price|share price|crypto price|bitcoin price|joke|meme|horoscope|astrology|dating|girlfriend|boyfriend|religion|politics|medical advice|symptoms|medicine|disease cure|translate|essay on)\b/i;

function inScope(message, jsonMode) {
  if (OFF_TOPIC.test(message) && !/\b(project|idea|domain|build|develop|recommendation system)\b/i.test(message)) return false;
  if (jsonMode) return /project|idea|domain/i.test(message);
  return SCOPE_WORDS.test(message) || /^(hi|hey|hello|namaste|yo|hii+|good (morning|afternoon|evening)|thanks|thank you|ok|okay|done|cool|nice|yes|no)\b/i.test(message.trim());
}

function studentContext(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const clean = {};
  for (const key of ['course', 'year', 'exp']) if (typeof value[key] === 'string') clean[key] = value[key].trim().slice(0, 100);
  if (Array.isArray(value.domains)) clean.domains = value.domains.slice(0, 30).filter(x => typeof x === 'string').map(x => x.slice(0, 100));
  return Object.keys(clean).length ? clean : null;
}

function models(env) {
  if (env.GEMINI_MODEL) return env.GEMINI_MODEL.split(',').map(x => x.trim()).filter(x => /^[a-zA-Z0-9._-]+$/.test(x)).slice(0, 3);
  return FALLBACK;
}

async function callGemini(fetchImpl, env, prompt, system, jsonMode) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw new AppError(503, 'CONFIG', 'AI is not configured. The site owner must set GEMINI_API_KEY in Vercel.');
  const timeout = integer(env, 'GEMINI_TIMEOUT_MS', 7000, 1000, 8000);
  const deadline = Date.now() + timeout;
  const configured = models(env);
  if (!configured.length) throw new AppError(503, 'CONFIG', 'No valid Gemini model is configured.');
  let last = new AppError(502, 'BUSY', 'AI is temporarily unavailable. Please try again.');
  for (const model of configured) {
    const remaining = deadline - Date.now();
    if (remaining < 900) break;
    const attempt = Math.min(5500, remaining - 200);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attempt);
    try {
      const generationConfig = { maxOutputTokens: jsonMode ? 2600 : 1100 };
      if (jsonMode) generationConfig.responseMimeType = 'application/json';
      const response = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ parts: [{ text: prompt }] }], generationConfig }), signal: controller.signal,
      });
      if (!response.ok) {
        if ([401, 403].includes(response.status)) throw new AppError(502, 'KEY', 'The server AI key was rejected. Please contact the site administrator.');
        if (response.status === 429) throw new AppError(429, 'QUOTA', 'AI quota reached. Please try again later.');
        if (response.status === 404) { last = new AppError(502, 'MODEL', 'The configured AI model is unavailable. Please contact the site administrator.'); continue; }
        if (response.status >= 500) { last = new AppError(502, 'BUSY', 'AI is temporarily unavailable. Please try again.'); continue; }
        throw new AppError(502, 'UPSTREAM', 'The AI provider could not process this request.');
      }
      const data = await response.json();
      const reply = (data.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
      if (!reply) { last = new AppError(502, 'EMPTY', 'AI returned no answer. Please try again.'); continue; }
      return { reply, model, provider: 'gemini' };
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error.name === 'AbortError') { last = new AppError(502, 'BUSY', 'AI took too long. Please try again.'); continue; }
      last = new AppError(502, 'UPSTREAM', 'The AI provider could not be reached. Please try again.');
    } finally { clearTimeout(timer); }
  }
  throw last;
}

async function handle(db, req, res, env, fetchImpl) {
  if (req.method === 'GET') {
    const configured = Boolean(env.GEMINI_API_KEY);
    return json(res, 200, { ok: configured, gemini: configured, keyConfigured: configured ? 'present' : 'missing', rateLimitPerMin: integer(env, 'RATE_PER_MIN', 15, 1, 120) });
  }
  if (req.method !== 'POST') throw new AppError(405, 'METHOD', 'Use POST for AI requests.');
  const user = await requireUser(db, req);
  const input = await body(req);
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (!message || message.length > 4000) throw new AppError(400, 'MESSAGE', 'Enter a message between 1 and 4,000 characters.');
  if (input.json !== undefined && typeof input.json !== 'boolean') throw new AppError(400, 'MESSAGE', 'Invalid JSON mode.');
  if (!inScope(message, Boolean(input.json))) throw new AppError(400, 'SCOPE', 'IDEA BOT only answers IDEA PLOT project-discovery questions.');
  if (!env.GEMINI_API_KEY) throw new AppError(503, 'CONFIG', 'AI is not configured. The site owner must set GEMINI_API_KEY in Vercel.');
  await aiLimit(db, req, user, env);
  const student = studentContext(input.student);
  const system = SCOPE + (student ? ` Student context: ${JSON.stringify(student)}.` : '') + (input.json ? ' Return ONLY a JSON array of project objects, with no markdown or commentary.' : ' Answer in normal conversational prose.');
  return json(res, 200, await callGemini(fetchImpl, env, message, system, Boolean(input.json)));
}

module.exports = { handle, inScope, callGemini };
