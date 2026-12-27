# Modulus Tasks

A full-stack Android to-do application: a **React Native CLI** client in TypeScript backed by a
**NestJS + MongoDB** REST API with JWT authentication.

Users register with an email and password, stay signed in across app restarts, and manage tasks that
carry a description, a scheduled start time, a deadline, a four-level priority, a category and tags.
The task list can be searched, filtered and sorted — including a **smart ranking** that blends
overdue status, deadline proximity, priority and scheduled time into one order.

Every user sees only their own tasks. Ownership is always taken from the verified JWT, never from
anything the client sends.

---

## Table of contents

- [Features](#features)
- [Technology](#technology)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Backend setup](#backend-setup)
- [Mobile setup](#mobile-setup)
- [Environment variables](#environment-variables)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Smart sorting](#smart-sorting)
- [Testing](#testing)
- [Demo script](#demo-script)
- [Troubleshooting](#troubleshooting)

---

## Features

### Authentication

- Register with name, email and password
- Log in with registered credentials
- Passwords hashed with bcrypt before database storage; use HTTPS outside local development
- JWT bearer tokens with a configurable expiry
- Session restored automatically on app launch, validated against `GET /auth/me`
- Global 401 handling: an expired or revoked token clears the session and returns the user to login
- Log out

### Task management

- Create, read, update and delete tasks
- Mark complete / reopen, with a completion timestamp
- Title, description, scheduled date & time, deadline, priority, status, category, tags
- Every task persisted in MongoDB and scoped to its owner

### Organising

- **Search** across title and description, debounced as you type
- **Filters** — All / Pending / Completed / Overdue, four priority levels, and category
- **Sorting** — Smart (default), Deadline, Scheduled Time, Priority, Newest, Oldest
- **Categories** — six presets (Work, Personal, Study, Health, Shopping, Other) or any custom string
- **Tags** — up to ten per task, de-duplicated case-insensitively
- Clear-filters action, with distinct empty states for "no tasks yet" and "nothing matched"

### Dashboard

Every figure is computed from the real task list — nothing is faked or cached:

- Total, Pending, Completed and Overdue counts (each tapping through to a filtered list)
- Completion percentage with a progress bar
- Tasks due today, due within 48 hours, and completed this week
- Upcoming and high-priority previews

### Interface

- Shared design tokens for colour, spacing, radius, typography and elevation
- Priority shown with colour **and** an icon **and** a word, so it never depends on colour alone
- Prominent `OVERDUE` marker, strike-through and de-emphasis for completed tasks
- Pull-to-refresh, loading states, confirmation dialogs before deleting
- Optimistic completion toggle with rollback on failure
- Form validation with messages beside the field they belong to
- Android-appropriate touch targets and keyboard behaviour

---

## Technology

**Mobile**

```
React Native CLI 0.76      React Navigation 7 (native stack + bottom tabs)
TypeScript                 Redux Toolkit + React Redux
Axios                      AsyncStorage
React Hook Form + Zod      @react-native-community/datetimepicker
react-native-vector-icons  Jest + @testing-library/react-native
```

**Backend**

```
NestJS 10        MongoDB + Mongoose 8
TypeScript       JWT (@nestjs/jwt) + Passport
bcrypt hashing   class-validator / class-transformer
Joi (env schema) Jest + Supertest + mongodb-memory-server
```

> **A note on bcrypt.** The password hashing uses [`bcryptjs`](https://www.npmjs.com/package/bcryptjs),
> a pure-JavaScript implementation of the same bcrypt algorithm producing identical `$2a$` hashes.
> It was chosen over the native `bcrypt` binding because it installs without a C++ toolchain, which
> makes the project reliably reproducible on Windows, macOS and Linux. The security properties and
> the cost factor (10 rounds) are unchanged.

---

## Repository layout

```text
Modulus/
├── backend/
│   ├── src/
│   │   ├── auth/                 register, login, /me, JWT strategy
│   │   │   ├── dto/              RegisterDto, LoginDto
│   │   │   └── strategies/       jwt.strategy.ts
│   │   ├── users/
│   │   │   ├── schemas/          user.schema.ts
│   │   │   └── users.service.ts  bcrypt hashing, email normalisation
│   │   ├── tasks/
│   │   │   ├── dto/              Create / Update / Query DTOs
│   │   │   ├── schemas/          task.schema.ts + indexes
│   │   │   ├── task-urgency.ts   the smart ranking algorithm
│   │   │   ├── tasks.service.ts  filtering, sorting, ownership
│   │   │   └── tasks.controller.ts
│   │   ├── common/
│   │   │   ├── decorators/       @Public(), @CurrentUser()
│   │   │   ├── guards/           JwtAuthGuard (registered globally)
│   │   │   ├── filters/          AllExceptionsFilter
│   │   │   └── interceptors/     TransformInterceptor ({ data, message })
│   │   ├── config/               env loading + Joi validation
│   │   ├── app.module.ts
│   │   └── main.ts               /api prefix, ValidationPipe, CORS
│   ├── test/                     end-to-end suite (in-memory MongoDB)
│   └── .env.example
│
├── mobile/
│   ├── android/                  native Android project
│   ├── ios/
│   ├── src/
│   │   ├── api/                  Axios instance, interceptors, endpoints, storage
│   │   ├── components/           AppButton, TaskCard, TaskForm, ConfirmDialog, …
│   │   ├── constants/            API base URL, storage keys, categories
│   │   ├── hooks/                typed dispatch/selector, debounce, refresh-on-focus
│   │   ├── navigation/           Root / Auth / Tab navigators + param types
│   │   ├── screens/              auth, home, tasks, profile
│   │   ├── store/                Redux store + authSlice, taskSlice
│   │   ├── theme/                design tokens
│   │   ├── types/                shared TypeScript types
│   │   └── utils/                date, urgency, stats, validation schemas
│   └── App.tsx
│
├── README.md
└── .gitignore
```

---

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 18 or newer | 22 LTS used during development |
| npm | 9 or newer | |
| MongoDB | 6 or newer | A local install, Docker, or a free MongoDB Atlas cluster |
| JDK | 17 | Required by the Android Gradle Plugin |
| Android Studio | Latest | For the SDK, platform tools and an emulator |
| Android SDK | Platform 35, Build-Tools 35.0.0 | Matches this React Native version |

Set `JAVA_HOME` and `ANDROID_HOME`, and put `platform-tools` on your `PATH`.

**MongoDB via Docker**, if you would rather not install it:

```bash
docker run -d --name todo-mongo -p 27017:27017 mongo:7
```

---

## Backend setup

```bash
cd backend
npm ci
cp .env.example .env      # Windows: copy .env.example .env
npm run start:dev
```

The API starts on <http://localhost:3000/api>. Confirm it is up:

```bash
curl http://localhost:3000/api/health
# {"data":{"status":"ok","uptime":3},"message":"API is running"}
```

The server binds to `0.0.0.0` so the Android emulator can reach it.

Other scripts:

```bash
npm run build        # compile to dist/
npm run start:prod   # run the compiled build
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint + Prettier
npm test             # unit tests (no database needed)
npm run test:e2e     # end-to-end tests against an in-memory MongoDB
```

---

## Mobile setup

With the backend running and an emulator started:

```bash
cd mobile
npm ci
npm start            # Metro bundler, leave this running
```

In a second terminal:

```bash
cd mobile
npm run android
```

Other scripts:

```bash
npm run typecheck
npm run lint
npm test
```

### The emulator and `localhost`

Inside the Android emulator, `localhost` refers to the *emulator*, not your machine. The emulator
exposes the host loopback interface as **`10.0.2.2`**, which is the Android fallback when
`API_BASE_URL_OVERRIDE` is `null`:

```text
http://10.0.2.2:3000/api
```

The checked-in [`mobile/src/constants/config.ts`](mobile/src/constants/config.ts) currently has a
LAN address override. A fresh checkout on another machine must change this before starting Metro:

```ts
// Android emulator: use the built-in host alias (10.0.2.2).
const API_BASE_URL_OVERRIDE: string | null = null;
```

For a **physical device**, replace `null` with the development computer's LAN URL (for example,
`'http://192.168.1.20:3000/api'`), connect both devices to the same trusted Wi-Fi network, and
ensure the host firewall permits port 3000 for that network. Check `/api/health` from the device
browser before debugging the app itself.

The debug manifest permits development HTTP. For a locally sideloaded release APK, the main
[network security configuration](mobile/android/app/src/main/res/xml/network_security_config.xml)
allows cleartext only for listed development hosts. If the LAN address changes, update the
matching development entry there as well. Use an HTTPS API URL for real deployments; do not
expand the cleartext allowlist to production hosts.

---

## Environment variables

`backend/.env` — created from `.env.example`, and never committed.

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `PORT` | no (3000) | `3000` | HTTP port |
| `MONGODB_URI` | **yes** | `mongodb://127.0.0.1:27017/todo_app` | Database connection string |
| `JWT_SECRET` | **yes** | a long random string | Signs access tokens; minimum 16 characters |
| `JWT_EXPIRES_IN` | no (`7d`) | `7d` | Token lifetime |
| `CORS_ORIGIN` | no (`*`) | `*` | Comma-separated allowed origins |

The configuration is validated with Joi at startup, so a missing or too-short secret stops the
server immediately rather than letting it run insecurely.

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Architecture

```text
┌──────────────────────────────────────────┐
│  React Native (TypeScript)               │
│                                          │
│  Screens ── Redux Toolkit ── Axios       │
│               (slices)      (one client) │
│                  │              │        │
│           AsyncStorage    interceptors:  │
│           (JWT + user)    attach bearer, │
│                           handle 401     │
└──────────────────┬───────────────────────┘
                   │  REST / JSON over HTTP
                   ▼
┌──────────────────────────────────────────┐
│  NestJS API  (prefix /api)               │
│                                          │
│  ValidationPipe ─ JwtAuthGuard (global)  │
│         │                 │              │
│    Controllers ────── Services           │
│         │                 │              │
│  TransformInterceptor  ownership checks  │
│  AllExceptionsFilter                     │
└──────────────────┬───────────────────────┘
                   │  Mongoose
                   ▼
┌──────────────────────────────────────────┐
│  MongoDB — users, tasks (indexed)        │
└──────────────────────────────────────────┘
```

**Decisions worth calling out**

- **Secure by default.** `JwtAuthGuard` is registered as a global `APP_GUARD`, so every route
  requires a valid token unless it explicitly opts out with `@Public()`. A newly added endpoint
  cannot accidentally ship unauthenticated.
- **Ownership from the token.** Services take the user id from `@CurrentUser('id')` and put it in
  the Mongo query itself. Another user's task is therefore indistinguishable from a non-existent one
  — both return **404**, which leaks nothing about other accounts.
- **One place for auth on the client.** The Axios instance attaches the bearer token and handles
  401 centrally; no screen contains authentication logic. Which stack renders is derived from Redux
  state, so login, logout and token expiry all take the same path.
- **One place for the API URL, and one for dates.** `constants/config.ts` and `utils/date.ts`
  respectively — neither is duplicated across screens.
- **One task form.** Create and Edit both render `TaskForm`, differing only in seeded values and the
  action dispatched on submit.

---

## API reference

All routes are under `/api`. Every response uses the same envelope:

```json
{ "data": { }, "message": "Task created successfully" }
```

Errors are equally consistent:

```json
{
  "statusCode": 400,
  "message": "Title is required",
  "errors": ["Title is required"],
  "path": "/api/tasks",
  "timestamp": "2026-09-02T17:21:47.888Z"
}
```

### Authentication

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | – | Create an account; returns the user and a token (**201**) |
| `POST` | `/api/auth/login` | – | Exchange credentials for a token (**200**) |
| `GET` | `/api/auth/me` | Bearer | Current profile; used to validate a stored token |

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo User","email":"demo@example.com","password":"Demo1234"}'
```

Password policy: at least 8 characters, at least one letter and at least one number. Emails are
lower-cased and trimmed, and are unique at the database level.

### Tasks

Every task route requires `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/tasks` | List the caller's tasks (supports the query parameters below) |
| `GET` | `/api/tasks/:id` | One task |
| `POST` | `/api/tasks` | Create (**201**) |
| `PATCH` | `/api/tasks/:id` | Partial update |
| `PATCH` | `/api/tasks/:id/toggle-complete` | Complete ⇄ reopen, maintaining `completedAt` |
| `DELETE` | `/api/tasks/:id` | Delete |

**Query parameters for `GET /api/tasks`**

| Parameter | Values | Notes |
| --- | --- | --- |
| `status` | `pending` \| `completed` | |
| `priority` | `low` \| `medium` \| `high` \| `urgent` | |
| `category` | any string | Matched case-insensitively |
| `tags` | `?tags=a&tags=b` or `?tags=a,b` | Matches any of them |
| `search` | any string | Case-insensitive, across title **and** description |
| `overdue` | `true` | Pending tasks whose deadline has passed |
| `sort` | `smart` \| `deadline` \| `scheduled` \| `priority` \| `newest` \| `oldest` | Defaults to `smart` |

```bash
curl "http://localhost:3000/api/tasks?status=pending&priority=high&category=Work&search=meeting" \
  -H "Authorization: Bearer $TOKEN"
```

### Status codes

`200` OK · `201` Created · `400` validation failed · `401` missing/invalid/expired token ·
`404` not found (including another user's task) · `409` email already registered ·
`500` unexpected error (logged server-side; never returns a stack trace)

### Data model

```ts
Task {
  id: string;
  userId: string;
  title: string;                                  // required, ≤ 120 chars
  description?: string;                           // ≤ 2000 chars
  scheduledAt?: string;                           // ISO 8601
  deadline?: string;                              // ISO 8601, ≥ scheduledAt
  priority: 'low' | 'medium' | 'high' | 'urgent'; // default 'medium'
  status: 'pending' | 'completed';                // default 'pending'
  category?: string;                              // ≤ 40 chars
  tags: string[];                                 // ≤ 10, de-duplicated
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}
```

Indexes follow the real read patterns — every one leads with `userId`, since every query is scoped
to the owner:

```text
{ userId, createdAt: -1 }        the default list
{ userId, status, deadline }     pending/overdue lookups
{ userId, priority }             priority filter
{ userId, category }             category filter
{ userId, tags }                 tag filter
{ title: text, description: text }
```

---

## Smart sorting

`sort=smart` is the default. Rather than ordering on one field, it scores each task and sorts by
that score, highest first. The score is a sum of independent, bounded parts — which keeps it easy to
predict and easy to explain:

| Component | Contribution | Why |
| --- | --- | --- |
| **Completed** | `-100`, plus up to `+10` for recency | Finished work always sits below anything outstanding; among completed tasks, the most recent come first |
| **Overdue** | `+100`, plus up to `+30` scaled by how late (saturating at 72h) | A missed deadline is the strongest signal there is. `100` exceeds the largest possible priority + deadline total, so overdue work can never be buried |
| **Deadline** | ramps `0 → 60` as the due date approaches over one week | Urgency should rise as time runs out, not jump at the last moment |
| **Priority** | `urgent 40`, `high 30`, `medium 20`, `low 10` | The user's own judgement, and the tie-breaker when no dates are set |
| **Scheduled** | ramps `0 → 20` over 48h; a passed scheduled time adds a flat `15` | Something you planned to start already deserves a nudge |
| **Staleness** | up to `+5` accrued over two weeks | Gently floats forgotten tasks up; too small to ever outrank a priority step |

Ties break by earlier deadline, then newest first, then id — so the same data always produces the
same order.

The consequence that matters in practice: **an overdue low-priority task outranks an urgent task due
next week.** That is deliberate — the deadline you have already missed is the more pressing one.

```text
Submit budget report   [low]     ← overdue by 36h
Prepare sprint review  [urgent]  ← due in 4h
Revise algorithms      [high]    ← no deadline
Buy groceries          [low]     ← due in 15 days
```

The implementation is `calculateTaskUrgency(task, now)` in
[`backend/src/tasks/task-urgency.ts`](backend/src/tasks/task-urgency.ts). It is pure and
deterministic: the same task and the same instant always give the same number.

The app carries a mirrored copy in [`mobile/src/utils/taskUrgency.ts`](mobile/src/utils/taskUrgency.ts).
The server remains the authority — it returns the list already ordered — but the client copy lets
the app keep a row in the right place immediately after a local change (completing a task, editing a
deadline) instead of waiting for a round trip. Both are covered by tests that pin the constants.

---

## Testing

### Backend

```bash
cd backend
npm test        # 55 unit tests
npm run test:e2e   # 42 end-to-end tests
```

Unit tests mock the Mongoose models, so **no database is required**. They cover password hashing and
email normalisation, duplicate-email rejection, login success and failure (including the identical
message for both failure modes, so emails cannot be enumerated), task creation defaults, tag
normalisation, date coherence, every sort mode, and ownership enforcement on read, update, complete
and delete.

The end-to-end suite boots the real Nest application against an **in-memory MongoDB**
(`mongodb-memory-server`, downloaded automatically on first run) and drives it over HTTP with
Supertest: registration, duplicate emails, weak passwords, login, `/auth/me`, the full task
lifecycle, filtering, search, overdue detection, smart ordering, persistence across a fresh login,
and the fact that one user receives `404` for every operation on another user's task.

### Mobile

```bash
cd mobile
npm test        # 105 tests
```

Covering the urgency algorithm and its ordering guarantees, every date utility, the Zod validation
schemas, the dashboard statistics, the API query builder, both Redux reducers — including the
optimistic completion toggle and its rollback — and the `TaskCard` component (overdue marker,
completed strike-through, tag overflow, and the accessibility labels its controls expose).

### Full check

```bash
cd backend && npm run typecheck && npm run lint && npm test && npm run test:e2e && npm run build
cd ../mobile && npm run typecheck && npm run lint && npm test
```

---

## Demo script

1. Launch the app — the splash screen appears while the stored session is checked.
2. **Register** — Demo User / `demo@example.com` / `Demo1234`.
3. You land on the dashboard, which shows zeroes and an empty state.
4. Tap the **+** button and create a Work task: a title, a description, a scheduled time, a deadline
   a few hours out, **Urgent** priority, the **Work** category, and the tags `#meeting` `#review`.
5. Add several more with different priorities and deadlines — including one whose deadline is in the
   past, so it shows as overdue.
6. Open **Tasks**. Under **Smart** sorting the overdue task sits at the top, above the urgent one.
   Switch the sort to **Priority** to see the ordering change.
7. Filter by **Urgent**, then by the **Work** category, then clear the filters.
8. Search for `meeting` — matches on both title and description.
9. Open a task, tap **Edit**, change its priority, and save.
10. Tap a task's checkbox to complete it — it flips immediately, gains a strike-through, and drops to
    the bottom.
11. Return to the dashboard: the counts, the progress bar and the percentage have all moved.
12. Note the `OVERDUE` marker and the "due in …" wording on the cards.
13. Delete a task — a confirmation dialog appears first.
14. Open **Profile** and **Log Out**.
15. **Log in** again with the same credentials.
16. Every remaining task is still there, loaded from MongoDB.
17. Close the app completely and reopen it — you are still signed in, with no login prompt.

---

## Troubleshooting

**"Cannot reach the server" in the app.** Check the backend is running (`curl
http://localhost:3000/api/health`) and that the app is pointed at `10.0.2.2` on the emulator, not
`localhost`. On a physical device, use your machine's LAN IP.

**Backend exits at startup with a config error.** `MONGODB_URI` or `JWT_SECRET` is missing or the
secret is under 16 characters. This is intentional — the server refuses to start misconfigured.

**MongoDB connection refused.** Make sure `mongod` is running, or start the Docker container above.

**Icons render as empty boxes.** The font copy step did not run. Rebuild with
`cd mobile/android && ./gradlew clean` then `npm run android` from `mobile/`.

**Metro serves stale code.** `npm start -- --reset-cache`.

**Gradle build fails.** Confirm `JAVA_HOME` points at JDK 17 (`java -version`) and that
`ANDROID_HOME` is set. Then `cd mobile/android && ./gradlew clean`.

---

## Security notes

- Passwords are bcrypt-hashed (10 rounds) and the hash is `select: false` on the schema, so it is
  never returned by an ordinary query; the schema's `toJSON` strips it as a second line of defence.
- The app persists a signed bearer JWT and a small cached profile in AsyncStorage; it does not
  persist the password. AsyncStorage is not encrypted credential storage. Before production use,
  migrate tokens to platform-backed secure storage (Android Keystore / iOS Keychain).
- Local login and registration send credentials in JSON over the configured HTTP connection.
  Use only disposable demo accounts on a trusted development network. For any real accounts,
  terminate TLS at the deployed API, configure an HTTPS client URL, and remove development-only
  cleartext exceptions from production builds.
- Secrets come from the environment and are validated at boot; `.env` is git-ignored and only
  `.env.example` is committed.
- `ValidationPipe` runs with `whitelist`, `forbidNonWhitelisted` and `transform`, so a request that
  smuggles an unexpected field (such as `userId` on a task) is rejected outright.
- Regex built from user input is escaped before it reaches MongoDB.
- Unexpected errors are logged server-side but returned to the client as a generic 500.
