# FitForge

FitForge is a full-stack fitness management application for organizing workouts, nutrition, recovery, and progress in one place. It combines a responsive React dashboard with an Express REST API and MongoDB-backed user data. An optional Gemini-powered coach can use a user's saved fitness records to provide contextual guidance.

## Features

### Personalized fitness workspace

- Register, sign in, sign out, recover an account, and manage a protected profile.
- Complete onboarding with personal fitness goals, workout preferences, nutrition targets, and optional health information.
- Review a dashboard of daily activity and fitness summaries.
- Configure profile preferences and reminders; view and manage in-app notifications.

### Workout planning and tracking

- Browse and filter a seeded exercise library, or add custom exercises.
- Create workout plans, start from templates, and schedule sessions.
- Record completed exercises, sets, reps, weights, and workout duration.
- Review workout history, personal records, and progressive-overload information.
- View scheduled workouts in the calendar.

### Nutrition and recovery

- Search the food catalog, add custom foods, and log meals.
- Review daily calories and macronutrients against personal targets.
- Log water intake.
- Track sleep, sleep quality, soreness, and fatigue in recovery logs.

### Goals, measurements, and reports

- Record body measurements and weight history; use the built-in BMI calculator.
- Create and track fitness goals and personal records.
- Explore progress analytics and dashboard charts.
- Compile weekly, monthly, or custom-period summaries and download them as PDF reports.

### AI Coach

- Ask fitness, nutrition, and recovery questions in saved conversation threads.
- The coach receives a snapshot of the authenticated user's profile and relevant saved records, such as workouts, meals, metrics, recovery logs, goals, and personal records.
- When appropriate, it can suggest actions such as adjusting nutrition targets, creating a workout plan, scheduling a rest day, or adding a goal. Suggested changes require user confirmation before they are applied.
- Gemini is the configured AI provider. The coach requires a server-side `GEMINI_API_KEY`; it is not available until that key is configured.

The coach is intended for general guidance, not medical diagnosis or treatment. Consult a qualified healthcare professional about medical conditions, pain, or injuries.

### Administration

Admin users have access to a protected dashboard for user management, exercise and food catalog management, and administrative summaries.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Routing and API requests | React Router, Axios |
| Charts and icons | Recharts, Lucide React |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Authentication and validation | JWT, bcryptjs, express-validator |
| AI | Google Gemini API (`@google/genai`) |
| Reports and scheduled reminders | jsPDF, jspdf-autotable, node-cron |
| Deployment adapter | Netlify Functions (`serverless-http`) |

## Getting started

### Prerequisites

- A recent Node.js LTS release and npm.
- A MongoDB Atlas cluster and database connection string. A local MongoDB server is not required.
- A Gemini API key only if you want to use the AI Coach.

### Install and configure

1. Install the project dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and set the values for your environment. For example, in PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure at least `MONGODB_URI` for persistent application data and authentication. The application connects to the `fitforge` database. Ensure your Atlas network access rules allow connections from your development or deployment environment.

4. Start the development server:

   ```sh
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). The Express server hosts the Vite development middleware and the `/api` endpoints on the same origin.

The server can start without a database connection, but database-backed features and authentication will be unavailable until MongoDB is configured.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes for app data | MongoDB Atlas connection string. The application selects the `fitforge` database. |
| `JWT_SECRET` | Yes in production | Secret used to sign authentication tokens. Use a strong, private value; production startup fails if it is missing. |
| `GEMINI_API_KEY` | For AI Coach | Server-side Google Gemini API key. |
| `PORT` | No | HTTP port; defaults to `3000`. |
| `APP_URL` | No | Public application origin; defaults to `http://localhost:3000`. |
| `CORS_ORIGIN` | No | Additional allowed frontend origin, if the frontend and API are hosted separately. |
| `ADMIN_EMAIL` | No | Email for an optional environment-configured administrator account. |
| `ADMIN_PASSWORD` | No | Password for the optional administrator account; choose a strong secret. |
| `ADMIN_NAME` | No | Display name for the optional administrator; defaults to `FitForge Admin`. |

Keep `.env` and all credentials private. Do not commit real API keys, database credentials, or production secrets.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the application with the development server. |
| `npm run build` | Create the optimized frontend build in `dist`. |
| `npm run preview` | Preview the Vite production build. |
| `npm start` | Start the application server. |
| `npm run lint` | Run the TypeScript compiler without emitting files. |
| `npm run seed:catalog` | Seed the exercise, food, and workout-template catalogs. |
| `npm run seed:admin` | Seed an administrator using the configured admin environment variables. |

Catalog seeding also runs automatically when the standalone server connects to the database. The seed scripts require a working MongoDB connection; administrator seeding also requires the admin credentials to be configured.

## Architecture

```text
src/
  components/       Shared interface components and application layout
  context/          Authentication and toast contexts
  lib/              API client and frontend utilities
  pages/            Dashboard and feature pages
server/
  config/           Environment and MongoDB connection
  middleware/       Authentication, validation, and request middleware
  models/           Mongoose data models
  routes/           REST API route modules
  services/         Coaching, reminders, and other application services
  jobs/             Scheduled reminder checks
  scripts/          Catalog and administrator seed scripts
netlify/functions/  Serverless API adapter
```

The frontend calls the Express API under `/api`. API modules cover authentication, users and onboarding, exercises, workouts, nutrition, recovery, metrics and goals, analytics, notifications, AI coaching, and administration. User-specific routes require authentication; administrator routes require the admin role.

Authentication uses signed JWTs delivered through an HTTP-only session cookie, with an in-memory bearer token used by the frontend API client. Passwords are hashed before storage. The server also uses Helmet, request validation, and rate limits on authentication and AI Coach endpoints.

## Deployment

The repository includes a Netlify configuration for building the Vite frontend and routing `/api/*` requests through a Netlify Function. Configure the environment variables in the deployment platform, including `MONGODB_URI` and a strong `JWT_SECRET`; add `GEMINI_API_KEY` to enable the coach.

The reminder cron job is started by the standalone server entry point after a successful database connection. A serverless deployment needs a separate scheduled-job setup if it should run periodic reminders.
