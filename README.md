# IDEA PLOT — Vercel deploy (key stays secret)

AI-powered final-year project discovery for college students.

**Your Interest. Your Ideas. Your Innovation.**

This folder is the deployable version: `index.html` contains **no API key**, and all AI
calls go to the serverless function in `api/chat.js`, which reads the key from Vercel's
environment variables.

---

## ⚠️ Read this first — the key is NOT in this repo

`index.html` here deliberately has `const _SK_BLOB = "";` and
`const AI_PROXY = "/api/chat";`.

- If you commit a Gemini key to a **public** repo, anyone can read it, burn your quota,
  and you cannot revoke it without breaking the live site.
- GitHub also scans public pushes for API keys and reports them to the provider.

**Rule:** the key lives in exactly one place — the Vercel dashboard. Never in a file,
never in a commit, never in chat screenshots.

### Verify before you push (10 seconds)

```bash
node ../tools/set-key.js --scan .
```

- `✅ No API keys found. Safe to commit and push.` → go ahead
- `✖ … embedded _SK_BLOB` → a key is baked into a file; clean it:

```bash
node ../tools/set-key.js --remove .
```

It also catches the *obfuscated* form (an encoded `_SK_BLOB`), which a plain
`grep` for `AQ.` would miss. To check the deployed function instead:

```bash
node ../tools/set-key.js --check-health https://<your-app>.vercel.app/api/chat
```

> Baked-in keys are only for the local demo build (`../index.html`), which you
> double-click offline. `--bake` refuses to touch `deploy/` on purpose.

---

## Deploy to GitHub, then Vercel

### 1. Push this folder to GitHub

```bash
cd idea-plot/deploy
git init
git add .
git commit -m "IDEA PLOT — Vercel deploy (no key)"
git branch -M main
git remote add origin https://github.com/<your-username>/idea-plot.git
git push -u origin main
```

### 2. Import the repo on Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → pick the repo
2. **Root Directory** → `deploy` *(skip if you pushed `deploy/` as the repo root)*
3. Framework Preset → **Other** (static HTML + `/api` functions, no build step)
4. **Deploy** — it builds in ~10 seconds

### 3. Add the key (this is the only place it ever lives)

Vercel → Project → **Settings → Environment Variables**:

| Name | Value | Environments |
|---|---|---|
| `GEMINI_API_KEY` | `AQ.…` (your key from aistudio.google.com) | Production, Preview, Development |
| `GEMINI_MODEL` | *optional* — e.g. `gemini-3.5-flash-lite` | Production |

Then **Deployments → ⋯ → Redeploy** so the function picks up the new variable.

### 4. Confirm it works

```bash
curl https://<your-app>.vercel.app/api/chat
# {"ok":true,"gemini":true,"keyConfigured":"present","rateLimitPerMin":15,"hint":"…"}
```

`keyConfigured:"present"` means the function can see the key — and note that the key
value itself is never echoed back. If it says `"missing"`, the env var did not reach
the function: check the variable name is exactly `GEMINI_API_KEY` and **redeploy**.

Open the site, log in, and the AI pill should read **"✅ AI enabled · server-managed"**.

### 5. Rotating the key later

New key in AI Studio → paste into the same env var → Redeploy. No code change, no
commit, no re-import. Deleting a leaked key takes seconds; that is the entire point of
this setup.

---

## Free-tier limits (measured, not guessed)

| Limit | Reality on a free AI Studio key |
|---|---|
| Requests per minute | **~15–18**, then HTTP 429 |
| 429 recovery | clears at the next minute |
| Burst behaviour | 12 rapid calls OK, 18th onward mostly blocked |
| Latency, `gemini-3.5-flash-lite` | ~450–700 ms |
| Latency, `gemini-flash-latest` | ~11 s |

The app degrades gracefully: on 429 the bot shows *"quota is used up right now…"* and
still answers from the built-in engine. The function also throttles **15 requests/min
per IP** (`RATE_PER_MIN` in `api/chat.js`) so one visitor cannot drain the shared quota.

---

## Structure

```
deploy/
├─ index.html        whole app — single file, no build step
├─ api/chat.js       serverless AI proxy (key from env, per-IP throttle)
├─ package.json      tells Vercel this is a plain Node project
├─ .gitignore        keeps .env / .vercel out of git
└─ README.md         this file
```

### If you prefer GitHub Pages instead

Pages serves static files only — no `api/` folder, so no server-side key. Use
`../deploy_static/` and see `README-pages.txt` there. Short version: the site works,
but each browser needs the key entered once via the admin panel (IDEA BOT → 🔑 →
*Save for all users*). Fine for a supervised demo; not for a public launch.
