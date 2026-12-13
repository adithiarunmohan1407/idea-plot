# 💡 IDEA PLOT

**Your Interest. Your Ideas. Your Innovation.**

An AI-powered project discovery platform that helps college students find the final-year project they actually want to build.

**Deploy:** Vercel (static + serverless) · **Frontend:** vanilla HTML/CSS/JS, no build step · **AI:** Google Gemini · **Tests:** 11/11 passing

---

## Contents

1. [What this is](#1-what-this-is)
2. [Screenshots](#2-screenshots)
3. [Features](#3-features)
4. [User journey](#4-user-journey)
5. [Tech stack](#5-tech-stack)
6. [Quick start](#6-quick-start)
7. [Deployment](#7-deployment)
8. [AI setup](#8-ai-setup)
9. [Project catalogue](#9-project-catalogue)
10. [Repository structure](#10-repository-structure)
11. [Backend API](#11-backend-api)
12. [Local data model](#12-local-data-model)
13. [Demo accounts](#13-demo-accounts)
14. [Verification](#14-verification)
15. [Limitations](#15-limitations)
16. [Roadmap](#16-roadmap)
17. [Contributing](#17-contributing)
18. [License](#18-license)

---

## 1. What this is

Picking a final-year project is usually guesswork. Students scroll WhatsApp groups, dig through half-finished GitHub repos, and settle on an idea that doesn't match their course, their skill level, or what interviewers want to see.

IDEA PLOT turns that into a guided journey. A student logs in, sets their course, year and technical experience, selects the domains they care about, and immediately sees projects matched to them — each with a problem statement, objective, real-world application, tech stack and a 5-step roadmap. They shortlist and compare, and IDEA BOT answers questions, explains trade-offs, and generates brand-new project ideas on demand.

The platform gives direction, never spoon-fed code. Every project detail ends with a roadmap, not an implementation. The student still has to build it.

### At a glance

| Metric | Value |
|---|---|
| Project ideas | 219 curated, across 59 domains |
| Engineering courses | 8, each with its own domain list |
| Technologies indexed | 194 |
| Difficulty split | 27 Easy · 111 Medium · 81 Hard |
| Frontend | Single self-contained `index.html` |
| AI | Google Gemini (Claude also supported) |
| Deployment | Static file + one serverless function |

---

## 2. Screenshots

Login screen:

![IDEA PLOT login screen](preview-login.png)

Student dashboard:

![IDEA PLOT student dashboard](preview-dashboard.png)

---

## 3. Features

### 3.1 Authentication

- **Register** with name, email and password — validation, duplicate-email detection, inline errors
- **Login** with a loading state and redirect to where you left off
- **Continue with Google** — works with any Google/Gmail/Workspace address. First visit asks for your email, later visits show a saved one-tap entry. Links to an existing password account instead of duplicating it
- **Forgot password** — demo reset-code flow with on-screen instructions
- **Logout** — clears the session, keeps profile, shortlist and chat history

Every form has real error messages, disabled states and success toasts. No dead buttons.

### 3.2 Onboarding

Four compulsory steps before reaching the app:

1. **Name** — pre-filled if you signed in with Google
2. **Course** — one of 8 engineering branches
3. **Academic year** — First Year to Final Year
4. **Technical experience** — Beginner, Intermediate or Advanced, each with a plain-English description

These answers drive everything downstream: which domains you are offered, which projects rank first, how IDEA BOT talks to you.

### 3.3 Course-filtered domain selection

- Domains appear only for the course you picked — a Civil student never sees VLSI Design
- At least one domain is compulsory; Continue stays disabled until you choose
- Domains are editable later from Profile, and Discover adapts immediately
- 102 course-to-domain mappings in total, 59 distinct domains

### 3.4 Project discovery

- **Difficulty filter** — All, Easy, Medium, Hard
- **Domain filter** — your domains, or All Domains to explore the full catalogue
- **Technology filter** — 194 technologies, built from the live catalogue
- **Search** — matches title, description, domain and tech stack
- **Result counter** — for example "Showing 15 project ideas · matched to Computer Science and Engineering"
- **Empty state** with a one-click Clear filters action
- Recommendation engine ranks by domain match, then by distance from your experience level — an Intermediate student sees Medium first, a Beginner sees Easy first

### 3.5 Project detail pages

| Section | Contents |
|---|---|
| Problem statement | The real-world gap that justifies the project |
| Overview | What you are actually building |
| Objective | The measurable outcome |
| Real-world application | Who uses it and where it ships |
| Technical stack | Frontend, Backend, Database, Languages, Libraries, APIs — always 6 rows, never blank |
| 5-step roadmap | Direction only, no implementation |
| Difficulty and complexity | Easy/Medium/Hard plus a 1–5 complexity bar |
| Skills you will practise | What to put on your resume |

### 3.6 Shortlist and compare

- Add or remove any project with the heart button
- Persists in your account — survives logout, re-login and refresh
- Compare two projects side by side; the compare button enforces the limit of 2 with a toast
- Live count badge in the navbar

### 3.7 IDEA BOT

A floating assistant on every screen.

- **Three engines** — Built-in (offline, zero setup), Google Gemini, Anthropic Claude
- **Six capabilities** — recommendations, explanations, difficulty guidance, innovation ideas, project comparison, custom idea generation
- **Uses your real context** — course, domains, experience level and shortlist are sent with each question
- **Scope-locked** — discusses IDEA PLOT, project ideas and any engineering or technology domain. Off-topic questions get a short apology, the reason, and a redirect. It also refuses to write your project for you
- **Graceful quota handling** — on HTTP 429 it says the quota is used up and answers from the built-in engine anyway, so the demo never dead-ends
- Chat history persists per account

### 3.8 Generative AI idea generator

On Discover, pick a domain and a count (3, 5 or 8) and the model returns brand-new ideas as strict JSON. The app validates, normalises and promotes them to first-class projects: they get detail pages, roadmaps, shortlist buttons, and are saved to your account so they survive logout.

### 3.9 Personalised dashboard

- Welcome banner with name, course, year, experience and domain chips
- Four KPI cards — recommended, shortlisted, recently viewed, domains selected
- Recommended for You, with a View all link
- Recently Viewed, last 6 projects opened
- My Shortlist, quick access to saved ideas
- Discover Something New call to action

### 3.10 Design

- Dark navy-to-violet gradient theme with animated blobs and floating code and AI glyphs
- Glassmorphism cards, gradient CTAs, hover-lift project cards
- Typography: Inter, with a monospace accent for code-flavoured labels
- Palette: `#7C3AED` purple, `#2563EB` blue, `#06B6D4` cyan, `#EC4899` pink, `#070B1F` navy
- Animations are short and non-blocking; nothing prevents interaction
- Responsive at 1024px, 820px and 600px breakpoints — verified with no horizontal scroll at 390px

---

## 4. User journey

```
Login / Register
      |
      v
Student Profile - name, course, year, experience
      |
      v
Domain Selection - compulsory, filtered by course
      |
      v
Project Discovery - search + difficulty/domain/tech filters
      |
      +------------> Generate new ideas with AI
      v
Project Details - problem, overview, stack, roadmap, skills
      |
      v
My Shortlist - save, remove, compare two
      |
      v
IDEA BOT - always available, on any screen
      |
      v
Personalised Dashboard - recommendations, recent, shortlist
```

---

## 5. Tech stack

| Layer | What is used | Why |
|---|---|---|
| Frontend | Vanilla HTML, CSS and JavaScript in one file | Zero build step, opens by double-click, deploys anywhere static |
| State | `localStorage` with in-memory fallback | Works even when storage is blocked (private mode, iframes) |
| AI (deployed) | Gemini via `api/chat.js` serverless function | Key stays on the server |
| AI (local demo) | Gemini or Claude via direct browser calls | Lets students use their own key without a server |
| Hosting | Vercel, static plus serverless | Free tier, private repos, instant env vars |
| Backend (optional) | Express 4, Mongoose 8, JWT, bcryptjs, Firebase Admin, helmet, express-rate-limit | Production path: real accounts, real database, real Google OAuth |

The `backend/` folder is a complete, runnable production API. The single-file frontend deliberately does not depend on it, so the site works with no database.

---

## 6. Quick start

### Option A — just open it

```bash
git clone https://github.com/<your-username>/idea-plot.git
cd idea-plot
```

Double-click `index.html`. No npm, no build, no server. The built-in AI engine answers immediately.

### Option B — run the deployed build locally

This serves `deploy/` and routes `/api/chat` into the real serverless handler, so what you see is exactly what Vercel runs.

```bash
# with AI
GEMINI_API_KEY=AQ.your_key_here node tools/preview-server.js

# or without a key, built-in engine only
node tools/preview-server.js
```

Open <http://localhost:8899>.

### Option C — full production stack

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, GEMINI_API_KEY
npm install
npm run seed
npm run dev               # http://localhost:5000
```

---

## 7. Deployment

The rule: the API key lives in an environment variable, never in the repository.

Three builds ship in this repo:

| Folder | Target | Key inside | How AI works |
|---|---|---|---|
| `index.html` | Local demo, double-click | none | Paste a key in the UI, or use built-in engine |
| `deploy/` | Vercel | none | Serverless function reads `GEMINI_API_KEY` |
| `deploy_static/` | GitHub Pages | none | Each browser enters a key once |

### Deploy to Vercel in five steps

Step 1 — verify nothing leaks before you push:

```bash
cd idea-plot
node tools/set-key.js --scan .
```

Step 2 — push to GitHub:

```bash
cd deploy
git init
git add .
git commit -m "IDEA PLOT"
git branch -M main
git remote add origin https://github.com/<you>/idea-plot.git
git push -u origin main
```

Step 3 — import at <https://vercel.com/new>, set Root Directory to `deploy`, Framework Preset to Other, then Deploy.

Step 4 — Settings, Environment Variables, add `GEMINI_API_KEY` with your key, then Redeploy. This is the step everyone forgets.

Step 5 — verify:

```bash
node tools/set-key.js --check-health https://<app>.vercel.app/api/chat
```

Expected response:

```json
{ "ok": true, "gemini": true, "keyConfigured": "present", "rateLimitPerMin": 15 }
```

Note what is missing: the key itself. The endpoint confirms it exists without echoing it.

Full step-by-step guide, including key rotation and leak recovery, is in [DEPLOY.md](DEPLOY.md).

### Why not just put the key in the HTML

Because anyone can open DevTools, look at the Network tab and read it — and a public repo publishes it to the world. GitHub also scans pushes for credentials and reports them to the provider. The Vercel setup costs one extra step and removes the entire class of problem.

---

## 8. AI setup

IDEA PLOT uses one key for everything: chat answers, explanations and idea generation.

### Get a key (free)

1. Go to <https://aistudio.google.com/apikey>
2. Sign in with any Google account
3. Create API key and copy it (it looks like `AQ.…` or `AIza…`)
4. The free tier is enough for hundreds of requests per day

### Where to put it

| Context | Where the key goes |
|---|---|
| Vercel, deployed | Settings, Environment Variables, `GEMINI_API_KEY` |
| Local preview server | `GEMINI_API_KEY=… node tools/preview-server.js` |
| Local demo file | IDEA BOT, key icon, paste and save. Stored in that browser only |
| GitHub Pages | Log in as admin, IDEA BOT, key icon, Save for all users |

### Model handling

Providers retire model IDs constantly, so IDEA PLOT discovers available models live and falls back through a ranked list. Measured on a real free key:

| Model | Latency for a short reply |
|---|---|
| `gemini-3.5-flash-lite` | 450–700 ms — ranked first |
| `gemini-flash-latest` | about 11 s |
| `gemini-3.5-flash` | about 14 s |
| `gemini-3.8-flash` | about 33 s |

The app caps each attempt at 18 s, retries once on transient 5xx errors, then falls back to the built-in engine. Retired IDs such as `gemini-1.5-flash` and `gemini-2.5-flash` can no longer break it.

### Free-tier reality, measured not guessed

| Metric | Value |
|---|---|
| Requests per minute | 15–18, then HTTP 429 |
| 429 recovery | clears at the next minute |
| Burst behaviour | 12 rapid calls OK, 18th onward mostly blocked |
| Serverless throttle | 15 requests per minute per IP (`RATE_PER_MIN`) |

Error codes returned by the function: `KEY`, `QUOTA`, `THROTTLE`, `BUSY`, `OTHER`, `CONFIG`. The UI turns each into a plain-English message plus a fallback answer.

---

## 9. Project catalogue

**219 projects, 59 domains, 194 technologies.**

| Difficulty | Count |
|---|---|
| Easy | 27 |
| Medium | 111 |
| Hard | 81 |

Every project carries a title, domain, difficulty, complexity from 1 to 5, three to six technologies, an icon, a description, a problem statement, an overview, an objective, a real-world application, a six-part tech stack, and the skills it practises.

### Courses and domain counts

| Course | Domains |
|---|---|
| Computer Science and Engineering | 18 |
| Information Technology | 15 |
| Artificial Intelligence and Data Science | 14 |
| Electronics and Communication | 10 |
| Electrical and Electronics | 11 |
| Mechanical Engineering | 11 |
| Civil Engineering | 10 |
| Other | 13 |
| **Total mappings** | **102** |

### Domains by course

**Computer Science and Engineering (18)**
Artificial Intelligence and Machine Learning · Web Development · Cybersecurity · Cloud Computing · Internet of Things · Blockchain · Data Science · Mobile Application Development · Computer Vision · Natural Language Processing · Generative AI · DevOps and Cloud Native · AR/VR and Metaverse · Edge Computing · Quantum Computing · Human-Computer Interaction · MLOps · Recommender Systems

**Information Technology (15)**
Web Development · Cloud Computing · Cybersecurity · Data Science · Artificial Intelligence and Machine Learning · Mobile Application Development · Internet of Things · Blockchain · DevOps and Cloud Native · Computer Vision · Generative AI · AR/VR and Metaverse · Edge Computing · Human-Computer Interaction · MLOps

**Artificial Intelligence and Data Science (14)**
Machine Learning · Deep Learning · Data Analytics · Natural Language Processing · Computer Vision · Predictive Analytics · Generative AI · Data Science · MLOps · Reinforcement Learning · Explainable AI · Time Series Forecasting · Recommender Systems · LLM Applications

**Electronics and Communication (10)**
Embedded Systems · Internet of Things · Robotics · VLSI Design · Communication Systems · Signal Processing · 5G and 6G Communication · Satellite and Drone Technology · Biomedical Electronics · Smart Sensors

**Electrical and Electronics (11)**
Embedded Systems · Internet of Things · Robotics · Power Systems · Control Systems · Signal Processing · Renewable Energy Systems · Smart Grid · EV and Battery Systems · Biomedical Electronics · Industrial Automation

**Mechanical Engineering (11)**
Robotics · CAD and CAM · Automation and PLC · Internet of Things · Additive Manufacturing · Thermal Systems · Electric Vehicles · CFD and Simulation · Biomechanics · Smart Manufacturing / Industry 4.0 · Drone Technology

**Civil Engineering (10)**
Smart Construction · Structural Health Monitoring · Internet of Things · GIS and Smart Cities · Sustainable Materials · Transportation Systems · BIM and Digital Twins · Disaster Management · Environmental Engineering · Smart Transportation

**Other (13)**
Artificial Intelligence and Machine Learning · Web Development · Data Science · Internet of Things · Mobile Application Development · Cybersecurity · Computer Vision · Natural Language Processing · Generative AI · Data Analytics · Robotics · DevOps and Cloud Native · AR/VR and Metaverse

---

## 10. Repository structure

```
idea-plot/
├── index.html                 Local demo build, open directly
├── DEPLOY.md                  GitHub and Vercel deployment guide
├── README.md                  This file
│
├── deploy/                    Vercel build, this is what you push
│   ├── index.html             Same app, AI_PROXY = "/api/chat", no key
│   ├── api/chat.js            Serverless AI proxy, key from env, per-IP throttle
│   ├── package.json           Marks the project as plain Node, no build
│   ├── .gitignore             Keeps .env and .vercel out of git
│   └── README.md              In-place deploy notes
│
├── deploy_static/             GitHub Pages build, static only
│   ├── index.html
│   └── README-pages.txt
│
├── tools/
│   ├── set-key.js             --scan, --remove, --bake, --check-health
│   ├── preview-server.js      Runs deploy/ and api/chat.js locally on port 8899
│   └── checks/smoke.py        End-to-end browser test, 11 checks
│
├── backend/                   Optional production API
│   ├── server.js              Express entry
│   ├── proxy.js               Standalone AI proxy for Render or Railway
│   ├── config/db.js           Mongoose connection
│   ├── middleware/auth.js     JWT verification
│   ├── models/                Student, Project, Shortlist, ChatHistory
│   ├── routes/                auth, profile, projects, shortlist, ai
│   ├── seed.js                Seeds sample projects
│   └── .env.example           Every variable, documented
│
└── preview-login.png          Screenshots used above
    preview-dashboard.png
```

---

## 11. Backend API

The optional Express API in `backend/` mirrors every feature the frontend uses.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | no | Create a student account |
| POST | `/api/auth/login` | no | Login, returns JWT |
| POST | `/api/auth/google` | no | Verify Google ID token, find or create student |
| POST | `/api/auth/forgot-password` | no | Password reset |
| GET, PUT | `/api/profile` | JWT | Read or update course, year, experience, domains |
| GET | `/api/projects` | JWT | Filtered recommendations, accepts course, domain, difficulty, tech, q |
| GET | `/api/projects/:id` | JWT | Project details, records a recent view |
| GET, POST | `/api/shortlist` | JWT | List or add shortlisted projects |
| DELETE | `/api/shortlist/:projectId` | JWT | Remove from shortlist |
| POST | `/api/ai/chat` | JWT | IDEA BOT, server-side key |
| POST | `/api/ai/generate` | JWT | Generate new project ideas |
| GET | `/api/health` | no | Liveness and provider status |

### Serverless function contract

`deploy/api/chat.js` is the only endpoint the static build needs.

Request:

```
POST /api/chat
{ "message": "…", "json": true, "student": { "course": "CSE" } }
```

Response:

```json
{ "reply": "…", "model": "gemini-3.5-flash-lite", "provider": "gemini" }
```

Health check:

```json
{ "ok": true, "keyConfigured": "present", "rateLimitPerMin": 15 }
```

CORS enabled, 9-second per-model timeout, per-IP throttle, and the key is never returned.

### Database schema

| Model | Fields |
|---|---|
| Student | name, email, passwordHash, course, year, experience, domains |
| Project | title, description, domain, difficulty, technologies, complexity, problemStatement, overview, objective, realWorldUse, techStack, roadmap, skills |
| Shortlist | studentId, projectId, addedAt, unique pair |
| ChatHistory | studentId, role, message, contextProjectId, createdAt |

### Environment variables

```ini
MONGO_URI=              # MongoDB Atlas connection string
JWT_SECRET=             # long random string
PORT=5000

FIREBASE_PROJECT_ID=    # for real Google sign-in and password reset
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

GEMINI_API_KEY=         # free tier: https://aistudio.google.com/apikey
GEMINI_MODEL=gemini-3.5-flash-lite,gemini-3.5-flash,gemini-flash-latest
ANTHROPIC_API_KEY=      # optional
CLAUDE_MODEL=claude-sonnet-5-5,claude-sonnet-5,claude-sonnet-4-6
```

---

## 12. Local data model

The single-file build keeps everything in `localStorage` under predictable keys.

| Key | Holds |
|---|---|
| `ip_users` | Registered accounts |
| `ip_session` | Current signed-in email |
| `ip_profile_<email>` | Course, year, experience, domains |
| `ip_short_<email>` | Shortlisted project IDs |
| `ip_recent_<email>` | Recently viewed project IDs |
| `ip_chat_<email>` | Chat history, last 60 messages |
| `ip_gen_<email>` | AI-generated ideas |
| `ip_ai_cfg_<email>` | Per-user AI engine preference |
| `ip_shared_key` | Owner-managed shared key slot, demo builds only |

Everything is namespaced by email, so two students on the same browser never see each other's shortlist. If `localStorage` is unavailable, the app falls back to an in-memory store and keeps working for the session.

---

## 13. Demo accounts

Present in the code for testing the demo build. They are not shown anywhere in the UI — the login page invites you to register instead.

| Role | Email | Password |
|---|---|---|
| Student | demo@ideaplot.com | demo123 |
| Site owner | admin@ideaplot.com | admin123 |

The owner account can manage a shared AI key. The demo student arrives pre-seeded with a CSE profile, three domains and two shortlisted projects.

In a production deployment with `backend/`, replace these with real accounts. The demo store never leaves the browser.

---

## 14. Verification

Everything below was run against `deploy/index.html` with the real key installed.

### End-to-end browser test

```bash
node tools/preview-server.js          # in one terminal
python3 tools/checks/smoke.py         # in another
```

Result:

```
✅ brand name rendered
✅ login view visible
✅ no demo credentials on login page
✅ app points at /api/chat proxy
✅ login -> dashboard
✅ AI pill shows server-managed
✅ projects render (15 cards)
✅ AI button path works - Generated 3 new ideas for Web Development
✅ shortlist persisted from account
✅ IDEA BOT answered
✅ no JS errors (0 found)

11 passed, 0 failed
```

### Other checks

| Check | Result |
|---|---|
| Serverless function, chat | 935 ms, real reply |
| Serverless function, JSON generation | 1.2 s, valid JSON |
| Empty message | 400, message is required |
| Throttle | 15 allowed, 5 blocked in one minute |
| Mobile at 390 px | no horizontal scroll, mobile nav visible |
| Toast placement | no overlap with top-bar controls |
| Tech-stack coverage | 0 empty rows out of 36 sampled |
| Key scan across all folders | no keys found |

### Leak prevention

```bash
node tools/set-key.js --scan .
```

Catches raw keys (`AQ.…`, `AIza…`, `sk-ant-…`) and encoded `_SK_BLOB` blobs that a plain grep would miss. `--bake` refuses to write a key into `deploy/` or `deploy_static/`, because those are the folders that get pushed.

---

## 15. Limitations

Worth stating plainly rather than discovering later.

- **Auth is a local simulation.** Accounts live in `localStorage`; passwords are not hashed and Google sign-in is a demo chooser, not real OAuth. The `backend/` folder has the real implementation using bcrypt, JWT and Firebase Admin.
- **Data does not sync across devices.** It is per-browser until you wire up the backend.
- **The local demo build embeds its key if you bake one in.** Anyone can read it. Only the deployed `deploy/` build is actually safe.
- **Free-tier quota is small**, roughly 15–18 requests per minute. The app degrades to the built-in engine rather than failing.
- **Project data is curated, not crawled.** 219 hand-written ideas is a feature for quality and a limit for breadth — the AI generator exists to fill the gaps.

---

## 16. Roadmap

- [ ] Wire the frontend to `backend/` so accounts sync across devices
- [ ] Real Google OAuth via Firebase
- [ ] Faculty mode — approve or comment on a student's shortlist
- [ ] Export a project proposal as a PDF
- [ ] Team formation for group projects
- [ ] Streaming AI responses instead of waiting for the full reply

---

## 17. Contributing

1. Fork the repository
2. Create a branch — `git checkout -b feature/your-idea`
3. Keep the build step-free: no bundler, no framework, everything in `index.html`
4. Run `node tools/set-key.js --scan .` before committing — never commit a key
5. Run `python3 tools/checks/smoke.py` to confirm nothing broke
6. Open a pull request

Since the whole app is one file, please test at 390 px and 1440 px before submitting.

---

## 18. License

MIT — free to use, modify and learn from. If you build on it, a link back is appreciated.

---

**IDEA PLOT** — Your Interest. Your Ideas. Your Innovation.

Built for students who would rather build something they care about.
