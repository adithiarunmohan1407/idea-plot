/**
 * /api/chat — Vercel serverless AI function
 *
 * The API key lives ONLY in Vercel's environment variables, never in the repo
 * and never in the browser. Students get AI automatically with no setup.
 *
 * Setup (Vercel dashboard → Project → Settings → Environment Variables):
 *   GEMINI_API_KEY = AQ.xxxxx
 * Then redeploy.
 */

const GEMINI_MODELS = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite,gemini-3.5-flash,gemini-flash-latest")
  .split(",").map((s) => s.trim()).filter(Boolean);

const SCOPE =
  "You are IDEA BOT, the project discovery assistant for IDEA PLOT, a site where college students " +
  "choose final-year projects. You help with project ideas, any engineering domain or technology, " +
  "courses, profiles, shortlisting, comparison, difficulty, tech stacks, skills, roadmaps and " +
  "placement guidance about projects. ALL domains and technologies are in scope — if a student asks " +
  "about a domain outside their own selection, answer it and mention they can switch domains or use " +
  "the All Domains filter. Only refuse clearly unrelated topics (weather, news, sports, entertainment, " +
  "personal advice, general trivia, or doing their homework for them); when refusing, briefly say you " +
  "are specialised for IDEA PLOT project discovery and redirect. Never output complete source code — " +
  "give direction, architecture and roadmaps only.";

/* ---- simple in-memory throttle (per warm instance) ---- */
const hits = new Map();
function throttled(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const max = parseInt(process.env.RATE_PER_MIN || "15", 10);
  const rec = hits.get(ip) || { count: 0, start: now };
  if (now - rec.start > windowMs) { rec.count = 0; rec.start = now; }
  rec.count += 1;
  hits.set(ip, rec);
  return rec.count > max;
}

async function callGemini(prompt, system, json, key) {
  let lastErr;
  for (const model of GEMINI_MODELS) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: json ? 2600 : 1100 },
      };
      if (json) body.generationConfig.responseMimeType = "application/json";

      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal }
      );
      clearTimeout(timer);

      if (!r.ok) {
        const t = await r.text();
        if (/API_KEY_INVALID|api key not valid|api key expired/i.test(t) || r.status === 401 || r.status === 403)
          throw Object.assign(new Error("The server's Gemini API key is invalid or expired."), { code: "KEY" });
        if (r.status === 429)
          throw Object.assign(new Error("AI quota reached for this minute. Please try again in a minute."), { code: "QUOTA" });
        if (r.status === 404 || /not found|unsupported/i.test(t)) { lastErr = new Error(`${model} unavailable`); continue; }
        if (r.status >= 500) { lastErr = new Error(`${model} busy`); continue; }
        throw Object.assign(new Error(`Gemini rejected the request (${r.status}).`), { code: "UPSTREAM" });
      }

      const j = await r.json();
      const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
      if (!text) { lastErr = new Error("empty response"); continue; }
      return { text, model };
    } catch (e) {
      clearTimeout(timer);
      if (e.name === "AbortError") { lastErr = new Error(`${model} timed out`); continue; }
      lastErr = e;
      if (e.code === "KEY" || e.code === "QUOTA") throw e;
    }
  }
  throw lastErr || new Error("AI unavailable");
}

module.exports = async function handler(req, res) {
  /* ---- CORS (same-origin on Vercel, so this is only for local testing) ---- */
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();

  /* ---- health check: never returns the key ---- */
  if (req.method === "GET") {
    const configured = !!process.env.GEMINI_API_KEY;
    /* key="missing" is the single most common deploy mistake, so it is
       named explicitly. The value itself is never echoed back. */
    const hints = [];
    if (!configured) hints.push("Set GEMINI_API_KEY in Vercel → Settings → Environment Variables, then redeploy.");
    hints.push("Tip: redeploy in Vercel → Deployments → ⋯ → Redeploy so new env vars take effect.");
    return res.status(200).json({
      ok: configured,
      gemini: configured,
      keyConfigured: configured ? "present" : "missing",
      rateLimitPerMin: parseInt(process.env.RATE_PER_MIN || "15", 10),
      hint: hints.join(" "),
    });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is not set in Vercel environment variables.", code: "CONFIG" });

    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
    if (throttled(ip)) return res.status(429).json({ error: "Too many requests from this device. Please wait a minute.", code: "THROTTLE" });

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const { message, student, json } = body || {};
    if (!message || !String(message).trim()) return res.status(400).json({ error: "message is required" });

    /* only tell the model about JSON when this call is actually generating ideas */
    const system = SCOPE + (student ? ` Student context: ${JSON.stringify(student)}.` : "") +
      (json
        ? ' Return ONLY a JSON array of objects (no markdown, no commentary) with keys: title, difficulty ("Easy"|"Medium"|"Hard"), tech (array of strings), complexity (1-5), emoji, desc, problem, objective, realWorld, stack, skills (comma separated).'
        : ' Answer in normal conversational prose. Do not output JSON unless the student explicitly asks for it.');

    const out = await callGemini(String(message), system, !!json, key);
    return res.status(200).json({ reply: out.text, model: out.model, provider: "gemini" });
  } catch (e) {
    const status = e.code === "QUOTA" || e.code === "THROTTLE" ? 429 : e.code === "CONFIG" ? 500 : 502;
    return res.status(status).json({ error: e.message, code: e.code || "ERROR" });
  }
};
