# IDEA PLOT

**Your Interest. Your Ideas. Your Innovation.**

IDEA PLOT is a web application that helps college students choose and plan final-year projects. It combines a curated project catalogue, course-based recommendations, a personalised dashboard, shortlisting and comparison, and an AI assistant called IDEA BOT.

The application gives students direction, architecture, skills and roadmaps. It does not provide complete project implementations or do assignments for them.

## Contents

1. Overview
2. Features
3. Project catalogue
4. User journey
5. Technology stack
6. Repository structure
7. Local setup
8. GitHub upload
9. Vercel deployment
10. Environment variables
11. Database
12. API reference
13. AI and security
14. Optional Google sign-in and password reset
15. Verification
16. Troubleshooting
17. Limitations and future improvements
18. Contributing
19. License

## 1. Overview

Students can register, select their course and academic year, choose their technical experience, and select domains they are interested in. IDEA PLOT then recommends projects and provides details that help them decide what to build.

This version uses a shared PostgreSQL database. Accounts and saved progress are not limited to one browser. The Gemini API key is kept on the server and is never sent to students.

### Important: accounts created before this version

The original version stored accounts and passwords only in browser localStorage. Those accounts cannot be recovered centrally from another device.

After deploying this version, register once again with the same email. The new account will then work across devices using the same deployed database. If you register on the original browser and URL, some existing non-sensitive profile, shortlist, recent-project, chat and generated-project data may be imported automatically. Old passwords and API keys are not imported.

## 2. Features

### Authentication

- Register with name, email and password.
- Login with email and password.
- Optional Remember me setting.
- Duplicate-email detection and clear validation messages.
- Passwords hashed with scrypt; plaintext passwords are not stored.
- Server-side sessions stored as hashed tokens and accessed through HTTP-only cookies.
- Logout revokes the current session.
- Optional real Google OAuth and email-based password reset.
- No hardcoded demo/admin passwords.

### Student onboarding

- Student name.
- Course selection from eight options.
- Academic year: First Year, Second Year, Third Year, Final Year or Other.
- Technical experience: Beginner, Intermediate or Advanced.
- At least one domain must be selected before entering project discovery.

### Course-based domain selection

- Domain choices are filtered by the selected course.
- Domains can be edited later from the profile.
- The catalogue has 59 distinct domains and 102 course-to-domain mappings.

### Project discovery

- Search by title, description, domain or technology.
- Filter by difficulty: All, Easy, Medium or Hard.
- Filter by selected domains or explore all domains.
- Filter by technology.
- Results counter and empty-state message.
- Recommendations consider selected domains and technical experience.

### Project details

Each project can include:

- Title, domain, difficulty and complexity rating from 1 to 5.
- Problem statement and project overview.
- Objective and real-world application.
- Six technical-stack categories: frontend, backend, database, languages, frameworks/libraries and APIs/tools.
- A five-step development roadmap.
- Skills to practise and interview topics.
- Resume guidance and a hirer score where available.

### Shortlist and comparison

- Add or remove projects using the heart button.
- Shortlists are stored in the account and survive logout and login.
- Compare exactly two projects side by side.
- A navigation badge shows the shortlist count.

### Personalised dashboard

- Welcome message and student profile summary.
- Recommended projects.
- Recently viewed projects, with the latest six shown.
- Shortlist preview.
- Counts for recommendations, shortlist, recent projects and selected domains.
- Discover Something New section.

### IDEA BOT

- Floating assistant available throughout the application.
- Helps with recommendations, explanations, difficulty fit, innovation ideas, comparisons and project guidance.
- Uses course, year, experience and selected domains as context.
- Focuses on IDEA PLOT and engineering/technology project topics.
- Refuses unrelated topics and requests for complete project source code.
- Uses server-managed Gemini when configured.
- Falls back to built-in project guidance when the AI service is unavailable.
- Chat history is saved to the account, with the latest 60 messages retained.

### AI idea generator

- Generate 3, 5 or 8 new ideas for a selected domain.
- The server requests structured JSON from Gemini.
- Returned ideas are validated and normalised.
- Generated ideas receive detail pages, roadmaps and shortlist actions.
- Up to 60 generated ideas are retained in the account.

### Design

- Dark navy and violet theme with gradient accents.
- Responsive layout for desktop and mobile.
- Mobile navigation and a floating chat button.
- Toast notifications, loading states, empty states and validation feedback.

## 3. Project catalogue

The curated catalogue contains:

- 219 project ideas.
- 59 distinct domains.
- 194 indexed technologies.
- 27 Easy projects.
- 111 Medium projects.
- 81 Hard projects.
- 8 course options and 102 course-to-domain mappings.

| Course | Domain mappings |
|---|---:|
| Computer Science and Engineering | 18 |
| Information Technology | 15 |
| Artificial Intelligence and Data Science | 14 |
| Electronics and Communication | 10 |
| Electrical and Electronics | 11 |
| Mechanical Engineering | 11 |
| Civil Engineering | 10 |
| Other | 13 |

Examples of domains include Web Development, Artificial Intelligence and Machine Learning, Cybersecurity, Internet of Things, Cloud Computing, Computer Vision, Embedded Systems, Robotics, VLSI Design, Smart Construction, and Data Analytics.

The catalogue is curated rather than crawled. The AI generator can create additional ideas beyond the built-in catalogue.

## 4. User journey

1. Register or log in.
2. Complete the student profile.
3. Select at least one domain.
4. Discover and filter project ideas.
5. Open a project to review its problem, objective, stack and roadmap.
6. Shortlist projects and compare two at a time.
7. Ask IDEA BOT for guidance or generate new ideas.
8. Return to the personalised dashboard.

## 5. Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS and vanilla JavaScript |
| Frontend API helper | assets/app-api.js |
| Backend | Node.js, CommonJS, Vercel serverless functions |
| Database | PostgreSQL 13+; Neon is recommended for Vercel |
| Database driver | pg |
| Authentication | scrypt password hashing and opaque server-side sessions |
| AI | Google Gemini through a server-only proxy |
| Hosting | Vercel for static files and API functions |
| Build | A small Node script copies static files into public/ |

No frontend framework or bundler is required. GitHub stores the source; Vercel runs the website and API.

## 6. Repository structure

```text
.env.example
.gitignore
DEPLOY.md
README.md
index.html
package.json
package-lock.json
vercel.json

api/
  [...path].js
  chat.js
  health.js

assets/
  app-api.js

db/
  schema.sql

lib/
  ai.js
  app.js
  auth.js
  data.js
  db.js
  http.js
  rate-limit.js

scripts/
  build.js
  dev.js
  migrate.js
```

The public/ directory is generated during build and should not be committed.

## 7. Local setup

Requirements:

- Node.js 20.12 or newer; Node.js 22 is recommended.
- npm.
- PostgreSQL 13+ or a Neon database.

Commands:

```bash
npm install
cp .env.example .env
```

Fill DATABASE_URL in .env. Do not commit .env.

```bash
npm run db:migrate
npm run dev
```

Open http://localhost:3000.

To build the static output:

```bash
npm run build
```

Opening index.html directly is not supported for accounts or AI because the API must be running.

## 8. GitHub upload

Existing repository:

https://github.com/adithiarunmohan1407/idea-plot

Upload the contents of the corrected folder to the root of that repository. Do not create a new repository.

If using GitHub's website:

1. Open the repository.
2. Click Add file > Upload files.
3. Upload the contents of the corrected folder, not the outer folder or ZIP.
4. Replace matching files such as index.html, README.md, package.json, .gitignore and api/chat.js.
5. Commit directly to main, or create a branch and pull request if required by repository settings.

If using Git:

```bash
git pull origin main
# Copy the corrected files into the existing clone, replacing matching files.
git status
git add .
git commit -m "Fix shared accounts and secure AI"
git push origin main
```

Include .gitignore and .env.example. Do not upload .git, node_modules, public, .env, or real secrets.

## 9. Vercel deployment

1. Import the existing GitHub repository into Vercel.
2. Set Root Directory to the repository root.
3. Select Framework Preset: Other.
4. The included vercel.json sets Build Command to npm run build and Output Directory to public.
5. Create or connect a Neon PostgreSQL database.
6. Add DATABASE_URL in Vercel Settings > Environment Variables.
7. Add GEMINI_API_KEY if AI should be enabled.
8. Run db/schema.sql in the Neon SQL Editor, or run npm run db:migrate locally against the same database.
9. Redeploy after adding or changing environment variables.
10. Open /api/health on the deployed site.

Expected health response when configured:

```json
{"ok":true,"database":"ready","gemini":true}
```

If gemini is false, accounts still work but Gemini is not configured. If database says migration required, run db/schema.sql against the same database used by Vercel.

Use a pooled Neon connection string for serverless functions. Use separate databases for Production and Preview if you do not want test accounts mixed with production data.

## 10. Environment variables

| Variable | Required | Purpose |
|---|---|---|
| DATABASE_URL | Yes | PostgreSQL/Neon connection string; POSTGRES_URL is also accepted |
| GEMINI_API_KEY | For AI | Server-only Gemini key |
| APP_URL | For reset/Google | Exact public origin without a trailing slash |
| GEMINI_MODEL | No | Optional comma-separated model preference |
| RATE_PER_MIN | No | AI requests per account per minute; default 15 |
| AI_DAILY_LIMIT | No | AI requests per account per day; default 100 |
| AI_IP_PER_MIN | No | AI requests per IP per minute; default 60 |
| AI_IP_DAILY_LIMIT | No | AI requests per IP per day; default 500 |
| GOOGLE_CLIENT_ID | Optional | Google OAuth client ID |
| GOOGLE_CLIENT_SECRET | Optional | Google OAuth client secret, server-only |
| RESEND_API_KEY | Optional | Password-reset email service key, server-only |
| EMAIL_FROM | Optional | Verified sender address for reset emails |
| PORT | Local only | Local development port; default 3000 |

Never use NEXT_PUBLIC_ or VITE_ prefixes for secrets. Do not put real keys in index.html, README.md, .env.example or GitHub.

## 11. Database

The schema is in db/schema.sql and is safe to run more than once.

| Table | Purpose |
|---|---|
| users | Account ID, name, normalised email, password hash, optional Google subject and verification flag |
| sessions | Hashed session tokens, user ID and expiry |
| user_data | Per-user JSON data for profile, shortlist, recent projects, chat and generated projects |
| password_resets | Hashed single-use reset tokens and expiry |
| rate_limits | Persistent account/IP limits for authentication and AI |

Passwords and raw session/reset tokens are not stored in plaintext. Account data is isolated by user ID. Local storage is only a non-sensitive cache; old password and key entries are removed from browser storage.

## 12. API reference

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Login and set session cookie |
| GET | /api/auth/me | Session | Get current account |
| POST | /api/auth/logout | Session | Revoke current session |
| POST | /api/auth/forgot-password | No | Request reset email when configured |
| POST | /api/auth/reset-password | No | Use single-use token to reset password |
| GET | /api/auth/google | No | Start real Google OAuth |
| GET | /api/auth/google/callback | OAuth state cookie | Complete Google OAuth |
| GET | /api/data | Session | Read current account data |
| PATCH | /api/data | Session | Merge allowed account-data fields |
| GET | /api/chat | No | AI configuration status without exposing the key |
| POST | /api/chat | Session | Send a scoped AI request |
| GET | /api/health | No | Database and Gemini configuration status |

Example AI request body:

```json
{"message":"Suggest Python project ideas","json":false}
```

The server ignores client-supplied system prompts and API keys. The Gemini key is read only from the server environment.

## 13. AI and security

- Gemini calls are made only from the server.
- The API key is sent to Gemini in a header, not in a URL.
- The key is never returned by the API or included in browser code.
- AI POST requests require a valid login session and same-origin requests.
- Input size and output tokens are bounded.
- AI prompts are scoped to IDEA PLOT project topics.
- Account and IP rate limits are stored in PostgreSQL.
- Password-reset links expire after 30 minutes, are single-use and revoke sessions when used.
- Google sign-in accepts only verified Google emails. It does not silently link an existing unverified password account.

If a real key was ever committed or shared publicly, rotate or revoke it in the provider dashboard. Removing it from the current code does not revoke it.

Rate limits reduce misuse but cannot guarantee zero cost or prevent all abuse. Set provider-side quotas or budgets where available and monitor usage.

## 14. Optional Google sign-in and password reset

### Google sign-in

1. Create a Google OAuth Web application client.
2. Add this authorised redirect URI, replacing the domain with your own:

```text
https://your-domain.example/api/auth/google/callback
```

3. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and APP_URL in Vercel.
4. Redeploy.

For local development, add http://localhost:3000/api/auth/google/callback and set APP_URL to http://localhost:3000.

### Password reset email

1. Create a Resend account and verify a sender email or domain.
2. Set RESEND_API_KEY, EMAIL_FROM and APP_URL in Vercel.
3. Redeploy.

If email is not configured, the website shows a clear message. It never displays a fake reset code.

## 15. Verification

Recommended checks after deployment:

- Register an account on the deployed website.
- Log in from a second browser or device using the same email and password.
- Complete onboarding and verify that profile and domains persist.
- Shortlist a project and confirm it appears after logging in elsewhere.
- Log out and confirm the old session is invalidated.
- Check /api/health for database readiness.
- Check /api/chat for Gemini configuration status; no key should appear in the response.
- Confirm that unauthenticated AI requests return 401.

During development, six API integration tests and a separate two-browser cross-device test passed. The deployment-only folder omits optional test dependencies and files.

## 16. Troubleshooting

Account not found on another device:
- Old accounts were browser-only. Register once again on the updated website.

Database not configured:
- Set DATABASE_URL in Vercel and redeploy.

Migration required:
- Run db/schema.sql against the same database configured in Vercel.

AI unavailable:
- Set GEMINI_API_KEY and redeploy. The project catalogue and built-in chat guidance remain available.

Google or password reset unavailable:
- Configure the optional environment variables listed above.

GitHub Pages:
- GitHub Pages cannot run the database-backed API. Use Vercel for the full application.

## 17. Limitations and future improvements

- Old browser-only accounts are not automatically recoverable from other devices.
- Password registration does not currently send an email-verification message.
- Account data syncs when saved and loaded; it is not live push sync between already-open devices.
- AI availability depends on provider quota and model availability.
- The catalogue is curated, not automatically crawled.
- Possible future additions include email verification, faculty approval, PDF proposal export, team formation and streaming AI responses.

## 18. Contributing

1. Fork or branch from the existing repository.
2. Make focused changes and keep secrets out of source files.
3. Run npm run build before submitting changes.
4. Test registration, login, data sync and AI behaviour.
5. Open a pull request with a clear description of the change.

## 19. License

The original repository README declares MIT. No separate LICENSE file is included in this deployment folder; add one if you want a formal licence notice in the repository.
