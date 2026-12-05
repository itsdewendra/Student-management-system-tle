# Student Progress Management System (SPMS)

A full-stack competitive programming progress tracker for educators and mentors. SPMS synchronizes Codeforces contest history and problem submissions on a configurable schedule, generates weak-tag problem recommendations, visualizes rating and activity analytics, and sends automated inactivity reminder emails.

- **Live Deployment**: [https://spms-by-tle.vercel.app](https://spms-by-tle.vercel.app)
- **Video Walkthrough**: [Full Application Demo](https://drive.google.com/file/d/17fy1loNoN4N1liWAdyQsnveelq0l0JnR/view?usp=sharing)
- **Repository**: [https://github.com/itsdewendra/Student-management-system-tle](https://github.com/itsdewendra/Student-management-system-tle)

## Table of Contents

- [Architecture](#architecture)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Configuration and Environment Variables](#configuration-and-environment-variables)
- [Build, Run, and Test](#build-run-and-test)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Scheduled Jobs and Email Safety](#scheduled-jobs-and-email-safety)
- [Security and Privacy](#security-and-privacy)
- [Screenshots](#screenshots)
- [License](#license)
- [Support and Acknowledgments](#support-and-acknowledgments)

## Architecture

SPMS separates a React single-page application (`client/`) from an Express and Mongoose API server (`server/`). Scheduled and on-demand jobs synchronize student contest and submission data from the Codeforces public REST API into MongoDB, trigger recommendation generation, and evaluate 7-day inactivity alerts via Nodemailer.

```mermaid
flowchart LR
  Admin["Admin Browser (React + Vite + NextUI)"] -->|"/api/* (Axios + HTTP-Only JWT Cookie)"| Api["Express API Server (Node.js + TypeScript)"]
  Api -->|"Mongoose ODM"| Db[("MongoDB")]
  Cron["CronScheduler (node-cron)"] -->|"Scheduled Batch Sync"| Sync["CodeforcesProfileSyncService"]
  Api -->|"Manual or Profile Sync"| Sync
  Sync -->|"HTTPS REST (2s Rate Limit)"| Cf["Codeforces Public API"]
  Sync -->|"Read and Upsert Records"| Db
  Sync -->|"Weak-Tag Analysis"| Rec["RecommendationService"]
  Rec -->|"Store Top 10 Problems"| Db
  Sync -->|"7-Day Inactivity Check"| Inactivity["InactivityDetectionService"]
  Inactivity -->|"SMTP Delivery (Nodemailer)"| Mail["Student Email Alerts"]
```

### Repository Structure

```text
Student-management-system-tle/
|-- assets/screenshots/       # Application UI screenshots
|-- client/                   # React + Vite + TypeScript frontend
|   |-- .env.example          # Frontend environment template
|   `-- src/
|       |-- components/       # Auth, navigation, student CRUD, and profile charts
|       |-- context/          # AuthContext state provider
|       |-- hooks/            # Sync status polling hook (useStudentSync)
|       |-- pages/            # Home, Students, StudentProfile, AdminSettings
|       `-- plugins/          # Axios instance configured with VITE_API_URL
|-- server/                   # Express + TypeScript + Mongoose backend
|   |-- .env.example          # Backend environment template
|   `-- src/
|       |-- config/env.ts     # Environment loading and fail-fast validation
|       |-- controllers/      # Auth, student, profile analytics, and sync handlers
|       |-- middleware/       # JWT cookie verification and admin role guards
|       |-- models/           # Mongoose schemas and indexes
|       |-- routes/           # /api/auth, /api/students, /api/profile, /api/sync
|       |-- scripts/          # Problem sync, student seed, and SMTP test utilities
|       |-- services/         # Codeforces sync, cron, recommendations, email, inactivity
|       |-- toggleAutoEmailOff.ts  # Bulk opt-out script for autoEmailEnabled
|       `-- utils/            # Winston logger, keep-alive ping, Codeforces helpers
`-- package.json              # Root workspace scripts (concurrently dev/build)
```

## Features

### Student and Cohort Management

- Create, view, search, sort, paginate, edit, and delete student profiles (`GET /api/students`, `POST /api/students`, `PATCH /api/students/:id`, `DELETE /api/students/:id`).
- Validate Codeforces handles against `https://codeforces.com/api/user.info` before creating or updating records and trigger immediate background profile synchronization.
- Export student records to CSV directly from the management view.
- Cascade deletion of dependent `ContestHistory`, `Submission`, and `RecommendedProblem` documents when a student is removed.

### Competitive Programming Analytics

- **Contest History**: Interactive rating progression charts, rank metrics (`avgRank`, `bestRank`, `worstRank`), problem solve rate, and filter windows (`30`, `90`, `365` days).
- **Problem Solving**: Rating distribution buckets (`0-799` through `3500+`), GitHub-style daily submission heatmap, top 10 solved tags, most difficult solved problem, average rating, and average problems solved per day.
- **Problem Recommendations**: Automated top-10 problem recommendations based on a student's top 5 weak tags (tags where failed submissions exceed `OK` verdicts over the past 365 days) within `currentRating +/- 200`.

### Automated Synchronization and Notifications

- **Rate-Limited Codeforces Sync**: `CodeforcesProfileSyncService` enforces a 2-second minimum interval between API requests, limits concurrent profile syncs to 5, paginates submissions in chunks of 200 over a 365-day window, and retries HTTP `429` responses using `Retry-After` headers or exponential backoff.
- **Dynamic Cron Scheduling**: Administrators can toggle automatic sync (`isAutoSyncEnabled`) and set natural-language schedules (for example, `every day at 2am`, `every weekday at 6:30pm`, `every weekend at 10am`, `every monday at 1am`) backed by `node-cron` and `SystemSetting`.
- **Manual Sync Cooldown**: Enforces a 6-hour cooldown between batch `POST /api/sync/all` executions to protect Codeforces API limits.
- **Inactivity Alerts**: Detects students who have not submitted in 7 days (with a 3-day cooldown between reminders) and sends HTML/text reminders when `autoEmailEnabled` is `true`.

## Technology Stack

### Frontend (`client/`)

- **Framework and Build**: React 19, TypeScript, Vite 6
- **Routing and State**: React Router DOM 7, Zustand 5, React Context (`AuthContext`)
- **UI and Styling**: NextUI (`@nextui-org/react`), Tailwind CSS, Framer Motion, Lucide React, Sonner, `next-themes`
- **Data Visualization**: React Google Charts, React Activity Calendar, React Big Calendar, FullCalendar
- **HTTP Client**: Axios (`withCredentials: true`)

### Backend (`server/`)

- **Runtime and Framework**: Node.js, Express 5, TypeScript 5.8
- **Database**: MongoDB with Mongoose 8 ODM
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) via HTTP-only cookies, `bcryptjs` password hashing
- **Scheduling and Email**: `node-cron`, Nodemailer
- **Logging and Utilities**: Winston (console logging in all modes; rotating file logs in `production`), `dotenv`, Axios

## Prerequisites

- **Node.js**: v18 or higher (LTS recommended)
- **npm**: v9 or higher
- **MongoDB**: v5.0 or higher (local instance or MongoDB Atlas cluster)
- **SMTP Account** (optional): Required only if testing or sending inactivity notification emails

## Configuration and Environment Variables

Copy the environment templates into place before running the application locally:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Backend Variables (`server/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MONGODB_URI` | Yes | None | MongoDB connection string. Server startup fails fast if missing (`server/src/config/env.ts`). |
| `JWT_SECRET` | Yes | None | Secret used to sign and verify auth cookies. Server startup fails fast if missing. |
| `JWT_EXPIRES_IN` | No | `7d` | Expiration window passed to `jsonwebtoken` (`getJwtExpiresIn`). |
| `PORT` | No | `3000` | HTTP port bound by Express (`server/src/server.ts`). |
| `NODE_ENV` | No | `development` | Controls Winston log level (`debug` vs `info`) and production file transports under `logs/`. |
| `TZ` | No | `UTC` | Timezone passed to `node-cron` in `CronScheduler` (for example, `Asia/Kolkata`). |
| `CLIENT_URL` | Recommended | None | Allowed CORS origin with credentials enabled (for example, `http://localhost:5173`). |
| `SERVER_URL` | No | None | Public server URL; when set, triggers a 14-minute keep-alive HTTP GET ping (`keepAlive.utils.ts`). |
| `SMTP_HOST` | For email | `smtp.gmail.com` | SMTP hostname used by `EmailService` and `testEmail.ts`. |
| `SMTP_PORT` | For email | `587` | SMTP port (`secure: false`, STARTTLS). |
| `SMTP_USER` | For email | `""` | SMTP username and default sender address. |
| `SMTP_PASS` | For email | `""` | SMTP password or app password. |
| `AUTH_CODE` | Optional | `""` | Cookie value used only by `server/src/scripts/seedStudents.ts`. |

### Frontend Variables (`client/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | Yes | None (used by Axios) | Base URL for Axios requests (`client/src/plugins/axios.ts`), e.g. `http://localhost:3000/api`. |
| `VITE_SERVER_URL` | No | `http://localhost:3000` | Base URL used by `client/src/config.ts` and the Vite dev proxy (`vite.config.ts`). |

Note: `client/vite.config.ts` also defines a Vite dev-server `/api` proxy target; configuring `VITE_API_URL=http://localhost:3000/api` in `client/.env` directs Axios straight to your local Express server.

## Build, Run, and Test

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/itsdewendra/Student-management-system-tle.git
cd Student-management-system-tle
npm run install:all
```

### 2. Run in Development

From the repository root (starts both backend and frontend concurrently):

```bash
npm run dev
```

Or run each workspace separately:

```bash
# Terminal 1: Backend (nodemon src/server.ts)
cd server
npm run dev

# Terminal 2: Frontend (vite)
cd client
npm run dev
```

Default local URLs:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000`

### 3. Typecheck, Lint, and Production Build

```bash
# Build both server (tsc) and client (tsc -b && vite build)
npm run build

# Server-only typecheck and build
cd server
npx tsc --noEmit
npm run build

# Client-only typecheck, lint, and build
cd client
npx tsc -b --noEmit
npm run lint
npm run build
```

Note: No automated unit/integration test script is configured in root, `server/package.json`, or `client/package.json`.

### 4. Operational Utility Scripts (`server/`)

Run these inside `server/` with `server/.env` configured:

```bash
# Sync Codeforces problemset catalog into the Problem collection (needed for recommendations)
npx ts-node src/scripts/syncCFProblems.ts

# Verify SMTP connectivity and send a test message to SMTP_USER
npx ts-node src/scripts/testEmail.ts

# Disable autoEmailEnabled across all opted-in students
npx ts-node src/toggleAutoEmailOff.ts

# Seed sample student profiles (see email safety warning below)
npx ts-node src/scripts/seedStudents.ts
```

## API Reference

All routes are mounted in `server/src/server.ts`. Protected endpoints require a valid HTTP-only `token` JWT cookie set by `/api/auth/login`.

### Authentication (`/api/auth`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/login` | Public | Validates email/password and sets HTTP-only `token` cookie. |
| `POST` | `/api/auth/register` | Public | Disabled (`403`) while `isRegistrationEnabled` is `false` in `auth.controller.ts`. |
| `GET` | `/api/auth/me` | `protect` | Returns authenticated user profile (`id`, `name`, `email`). |
| `POST` | `/api/auth/logout` | `protect` | Clears the `token` cookie. |

### Students (`/api/students`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/students` | `protect` | Paginated, searchable, sortable student list (`page`, `limit`, `search`, `sortBy`, `order`). |
| `GET` | `/api/students/:id` | `protect` | Fetch single student document by MongoDB ID. |
| `POST` | `/api/students` | `protect` | Validate Codeforces handle and create student (`name`, `email`, `phoneNumber`, `codeforcesHandle`), then sync profile. |
| `PATCH` | `/api/students/:id` | `protect` | Update student metadata/handle and re-sync Codeforces data. |
| `DELETE` | `/api/students/:id` | `protect` | Delete student and cascade-delete dependent contests, submissions, and recommendations. |

### Student Profile Analytics (`/api/profile`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/profile/contest-history/:studentId` | Unauthenticated | Contest list, rating progression, and aggregate stats. Query: `days` (default `365`). |
| `GET` | `/api/profile/problem-solving/:studentId` | Unauthenticated | Rating buckets, heatmap, top tags, hardest problem, and recent solves. Query: `days` (default `30`). |
| `GET` | `/api/profile/recommendations/:studentId` | Unauthenticated | Top 10 weak-tag Codeforces problem recommendations for the student. |
| `PATCH` | `/api/profile/toggle-email/:studentId` | Unauthenticated | Toggle `autoEmailEnabled` boolean in request body (`{ "autoEmailEnabled": boolean }`). |

### Synchronization and Settings (`/api/sync`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/sync/settings` | `protect`, `hasAdminAccess` | Fetch current `SystemSetting` cron and auto-sync configuration. |
| `POST` | `/api/sync/settings` | `protect`, `hasAdminAccess` | Create initial `SystemSetting` document (`scheduleInput`, default `every day at 2am`). |
| `PATCH` | `/api/sync/settings/auto-sync` | `protect`, `hasCritialAccess` | Enable or disable scheduled sync (`{ "enabled": boolean }`). |
| `PATCH` | `/api/sync/settings/schedule` | `protect`, `hasEditAccess` | Update natural-language schedule (`scheduleInput`) and reload `CronScheduler`. |
| `POST` | `/api/sync/all` | `protect`, `hasCritialAccess` | Trigger batch sync for all students (subject to 6-hour cooldown). |
| `POST` | `/api/sync/:id` | `protect`, `hasCritialAccess` | Trigger immediate Codeforces sync for a single student ID. |

## Database Schema

SPMS defines seven Mongoose models in `server/src/models/`:

| Model | Collection | Key Fields and Indexes |
|-------|------------|------------------------|
| `User` | `users` | `name`, unique lowercase `email`, hashed `password`, `role` (`admin` or `student`), `adminConfig` (`hasEditAccess`, `hasDeleteAccess`, `hasCritialAccess`). |
| `Student` | `students` | `name`, `email` (unique), `phoneNumber`, `codeforcesHandle` (unique), `rating`, `maxRating`, `rank`, `country`, `lastSubmissionTime`, `lastContestTime`, `lastDataSync`, `syncStatus`, `lastInactivityEmailSent`, `inactivityEmailCount`, `autoEmailEnabled`. Text index on `name`, `email`, `codeforcesHandle`. |
| `ContestHistory` | `contesthistories` | `studentId`, `contestId`, `contestName`, `ratingChange`, `oldRating`, `newRating`, `rank`, `contestTime`, `totalProblems`, `problemsUnsolvedCount`. Unique compound index on `(studentId, contestId)`. |
| `Submission` | `submissions` | `studentId`, `submissionId`, `problemId`, `problemIndex`, `problemName`, `problemRating`, `verdict`, `submissionTime`, `solved`, `tags`. Unique compound index on `(studentId, submissionId)`. |
| `RecommendedProblem` | `recommendedproblems` | Unique `studentId`, array of `problems` (`problemId`, `problemName`, `problemIndex`, `problemRating`, `tags`). |
| `Problem` | `problems` | Unique `problemId`, `contestId`, `index`, `name`, `rating`, `tags`. Compound index on `(tags, rating)`. |
| `SystemSetting` | `systemsettings` | `cronSchedule` (default `0 2 * * *`), `scheduleInput`, `isAutoSyncEnabled` (default `false`), `lastSyncDate`, `lastUpdatedBy`. |

## Scheduled Jobs and Email Safety

> [!WARNING]
> **Prevent Unintended Outbound Emails During Local Testing or Seeding**
>
> Both student creation (`server/src/controllers/student.controller.ts`) and `server/src/scripts/seedStudents.ts` initialize `autoEmailEnabled: true` on every student record. Additionally, `seedStudents.ts` assigns synthetic `@gmail.com` addresses and sets `lastSubmissionTime` to `2005-01-01T00:00:00.000Z`, which immediately qualifies seeded records as inactive (>7 days). Whenever `CodeforcesProfileSyncService.syncAllProfiles` runs (via `CronScheduler` or `POST /api/sync/all`), `InactivityDetectionService` attempts to email every inactive student with `autoEmailEnabled: true` (at most once every 3 days).

Before running batch syncs or enabling cron against imported or seeded data:

1. **Leave SMTP credentials unset** (`SMTP_USER=` and `SMTP_PASS=`) in local `server/.env` unless explicitly testing `EmailService` with controlled recipient addresses.
2. **Bulk-disable automatic emails** across existing records using `server/src/toggleAutoEmailOff.ts`:
   ```bash
   cd server
   npx ts-node src/toggleAutoEmailOff.ts
   ```
3. **Keep `isAutoSyncEnabled` set to `false`** in `SystemSetting` until your target dataset, schedule, and email opt-in flags are verified.

## Security and Privacy

### Demo Account Notes

- For live portfolio evaluation (`https://spms-by-tle.vercel.app`), `client/src/components/auth/Signin.tsx` pre-populates demo credentials (`admin_spms@gmail.com` / `1234@Admin`) and displays them via a Sonner toast notification.
- `client/src/components/global/Navbar.tsx` conditionally renders the **System Management** (`/admin/settings`) link only when `user?.email === "admin_spms@gmail.com"`.
- `server/src/controllers/auth.controller.ts` sets `isRegistrationEnabled = false` so public sign-up (`POST /api/auth/register`) is disabled with HTTP `403`.

### Production Hardening Checklist

1. **Remove Demo Credentials**: Remove the pre-filled state and demo toast from `client/src/components/auth/Signin.tsx`, update `Navbar.tsx` to check role/permissions cleanly instead of the demo email string, and seed or create a private admin account in MongoDB.
2. **Use Strong Environment Secrets**: Generate a high-entropy `JWT_SECRET` (never reuse defaults) and keep `server/.env` and `client/.env` out of version control. `server/src/config/env.ts` enforces that `MONGODB_URI` and `JWT_SECRET` are present at boot with no hardcoded fallbacks.
3. **Rotate Exposed Credentials**: If database URIs or SMTP credentials were ever committed in prior repository history, rotate those credentials in MongoDB Atlas and your email provider.
4. **Restrict CORS**: Set `CLIENT_URL` in `server/.env` to the exact production frontend origin.
5. **Protect Profile Endpoints**: Note that `/api/profile/*` routes (including `PATCH /api/profile/toggle-email/:studentId`) currently do not apply `protect` middleware; add authentication/authorization checks before deploying sensitive student data publicly.

## Screenshots

### Home Page
![Home Page](./assets/screenshots/20250619_22411593.png)

### Student Management Table
![Student Table](./assets/screenshots/20250619_00312789.png)

### Student Profile Overview
![Student Profile](./assets/screenshots/20250619_00341170.png)

### Contest History Analysis
![Contest History](./assets/screenshots/20250619_00344117.png)

### Problem Solving Analytics
![Problem Solving Overview](./assets/screenshots/20250619_00353340.png)
![Problem Solving Breakdown](./assets/screenshots/20250619_00354658.png)

### Problem Recommendations
![Problem Recommendations](./assets/screenshots/20250619_00362157.png)

### System Settings
![System Settings](./assets/screenshots/20250619_00365692.png)

### Inactivity Email Reminder
![Email Reminder](./assets/screenshots/image.png)

## License

Licensed under the `ISC` license as declared in `package.json`.

## Support and Acknowledgments

- **Repository**: [https://github.com/itsdewendra/Student-management-system-tle](https://github.com/itsdewendra/Student-management-system-tle)
- **Issues**: [GitHub Issues](https://github.com/itsdewendra/Student-management-system-tle/issues)
- **Contact**: `devendrasooryavanshee@gmail.com`
- **Acknowledgments**: TLE Eliminators for project requirements, Codeforces for the public competitive programming API, and the open-source ecosystem powering the stack.
