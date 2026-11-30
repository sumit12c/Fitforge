# FitForge — AI-Powered Fitness Management Platform

FitForge is a full-stack dark-themed fitness management web application built with React, Vite, Tailwind CSS, Express, MongoDB Atlas (Mongoose ODM), and the Gemini AI SDK (`@google/genai`).

---

## 1. Prerequisites

- **Node.js** `v20+` (tested on `v22+`)
- **MongoDB Atlas** free or dedicated cluster (no local MongoDB installation required)
- **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

---

## 2. Local Setup & Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create your `.env` file from `.env.example`:**
   ```bash
   cp .env.example .env
   ```

3. **Configure `.env`:**
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   GEMINI_API_KEY=your_gemini_api_key_here
   JWT_SECRET=generate_a_random_secret_at_least_32_characters_long
   APP_URL=http://localhost:3000
   CORS_ORIGIN=http://localhost:3000
   PORT=3000
   ADMIN_EMAIL=admin@yourdomain.com
   ADMIN_PASSWORD=your_secure_admin_password
   ADMIN_NAME=FitForge Admin
   ```
   > **Note:** The database name `fitforge` is configured automatically in `server/config/db.ts`. Ensure your MongoDB Atlas **Network Access** allows your IP address (or `0.0.0.0/0` for development).

4. **Seed the initial Administrator account (optional if `ADMIN_EMAIL` & `ADMIN_PASSWORD` are in `.env`):**
   ```bash
   npm run seed:admin
   ```
   *(The exercise library, Indian & global food catalog, and 5 workout templates seed automatically on first database connection, or manually via `npm run seed:catalog`.)*

5. **Run in Development Mode (port 3000):**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

6. **Production Build & Start (traditional Node hosting):**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## 3. Deploy to Netlify

Netlify serves the Vite frontend as a static site and runs the Express API as a serverless function. API calls stay on the same site under `/api`; database and Gemini credentials remain server-side.

### Push the project to GitHub

The GitHub repository currently exists but is empty, and this local project folder does not have Git metadata. From PowerShell:

```powershell
cd C:\sumit_projects\fitforge
git init
git add .
git status
git check-ignore -v .env
```

Confirm `.env` is **not** listed in the staged files and `git check-ignore` reports it ignored, then create the initial commit and push:

```powershell
git commit -m "Prepare FitForge for deployment"
git branch -M main
git remote add origin https://github.com/sumit12c/Fitforge.git
git push -u origin main
```

If GitHub asks you to authenticate, use GitHub's browser sign-in or a GitHub token; do not put credentials in the remote URL. Never force-push over existing repository history.

### Configure Netlify

1. In Netlify, choose **Add new site → Import an existing project**, connect GitHub, and select `sumit12c/Fitforge`.
2. Use the repository root as the base directory. Netlify reads `netlify.toml` for the build command (`npm run build`), publish directory (`dist`), and function configuration.
3. Before deploying, open **Site configuration → Environment variables** and add:
   - `MONGODB_URI` — MongoDB Atlas connection string; Atlas Network Access must allow Netlify's connections. Use a dedicated, least-privilege database user.
   - `GEMINI_API_KEY` — server-side Gemini key.
   - `JWT_SECRET` — a newly generated random secret of at least 32 characters. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` — used to create/promote the bootstrap admin. They do not reset an existing account's password; change that password through **Settings → Change Password**.
   - `ADMIN_NAME` — optional.
   - `APP_URL` and `CORS_ORIGIN` — the exact deployed site origin, e.g. `https://your-site-name.netlify.app` (no trailing slash).
4. Set variables for **Production** and **Deploy previews** if using previews. Do not prefix secrets with `VITE_`; never commit `.env` or put secrets in frontend source.
5. Trigger **Deploy site**. Check **Deploys → Deploy log** if the build fails, then verify `https://your-site-name.netlify.app/api/health`.
6. After changing environment variables, redeploy so the function runtime receives the updated values.

API route names are necessarily visible to browser users; sensitive endpoints enforce authentication and authorization on the server. API keys and database credentials must never be embedded in frontend code. The health endpoint reports connection state without exposing database error details.

**Rotate credentials shared in chat before deploying.** Replace the exposed Gemini key and MongoDB database password. Change the existing admin password through **Settings → Change Password** before deployment if possible; setting `ADMIN_PASSWORD` only affects bootstrap creation. Put the replacements in Netlify's environment variables and your ignored local `.env`.

---

## 4. Database Collections (`fitforge`)

- `users` — Accounts, hashed credentials, onboarding preferences, health consent, macro targets, reminder preferences
- `exercises` — Searchable exercise catalog across 10 muscle groups
- `workoutPlans` — Custom workout plans and 5 customizable templates
- `workoutSessions` — Scheduled, active, paused, completed, missed, and rest-day sessions
- `foodItems` — Verified Indian/global nutrition catalog + user custom foods
- `meals` — Daily breakfast, lunch, dinner, snacks, and hydration records
- `recoveryLogs` — Daily sleep duration, sleep quality, soreness, fatigue, and rule-based readiness guidance
- `bodyMetrics` — Historical body weight, height, BMI, and circumference measurements
- `personalRecords` — Automatically detected max weight, max reps, and volume PRs
- `goals` — Weight, strength, consistency, nutrition, and recovery targets
- `notifications` — Deduplicated automated daily weight check-in reminders and PR alerts
- `chatConversations` — Persisted FitForge AI Coach conversations and confirmation-gated action proposals
- `adminLogs` — Audit log of administrative operations
