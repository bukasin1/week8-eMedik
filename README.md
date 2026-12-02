# eMedik

A full-stack hospital and patient portal. Patients book appointments, read their medical reports and prescriptions, and chat with their hospital in real time. Hospitals review appointment requests, manage their patients and record care.

**Stack:** React 19 · TypeScript · Vite · TanStack Query · Tailwind CSS 4 · Node.js · Express 5 · PostgreSQL · Prisma · Socket.IO · Zod · Vitest · Playwright · GitHub Actions · Docker

![Hospital dashboard](docs/screenshots/hospital-dashboard.png)

> **Demo accounts** (created by `pnpm db:seed`, password `Password123`): `demo.patient@emedik.dev` and `demo.hospital@emedik.dev`. The login page has one-click buttons for both.
>
> eMedik is a portfolio project. It is not certified for real patient data.

## Features

**Patients**

- Register with a hospital and get a hospital-scoped patient ID (for example `LGH-100001`).
- Request appointments; the API rejects past slots, invalid ranges and overlapping bookings.
- Cancel pending or confirmed appointments.
- Read medical reports (vitals, BMI, blood group, genotype, test results, clinical notes).
- See active and completed prescriptions.
- Chat with the hospital in real time.

**Hospitals**

- Dashboard with patient count, pending requests, today's appointments and active prescriptions.
- Confirm, decline, complete or cancel appointments. Allowed status changes are defined once in the shared package and enforced on both client and server.
- Search patients by name, reference ID or email; open a patient's full record.
- Add medical reports and prescriptions, and mark prescriptions completed.
- Message any of their patients.

**Engineering**

- One set of Zod schemas validates forms in the browser and requests on the API.
- HTTP-only, `SameSite=Lax` session cookie holding a JWT; "sign out everywhere" invalidates every token through a per-user token version.
- Every query is scoped to the signed-in patient or hospital, so one hospital cannot read another's patients. Tests cover this.
- Socket.IO handshakes are authenticated with the same session cookie, and sockets can only join conversations their user belongs to.
- Helmet, CORS allow-list, rate-limited auth routes, structured logging with cookies redacted, consistent JSON error format.
- Responsive layout with a mobile navigation drawer; loading, empty and error states on every page.

## Screenshots

| Patient dashboard                                            | Patient record (hospital view)                                  |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| ![Patient dashboard](docs/screenshots/patient-dashboard.png) | ![Patient record](docs/screenshots/hospital-patient-detail.png) |
| **Real-time messages**                                       | **Landing page**                                                |
| ![Messages](docs/screenshots/messages.png)                   | ![Landing page](docs/screenshots/landing.png)                   |

<img src="docs/screenshots/mobile-dashboard.png" alt="Mobile dashboard" width="280" />

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React SPA<br/>React Router · TanStack Query<br/>React Hook Form + Zod]
  end
  subgraph API[Node.js API]
    REST[Express REST routes<br/>/api/*]
    WS[Socket.IO<br/>chat rooms]
    AUTH[Cookie session + JWT<br/>role guards]
  end
  SHARED[[packages/shared<br/>Zod schemas · DTO types<br/>status rules · socket events]]
  DB[(PostgreSQL<br/>via Prisma)]

  UI -- fetch + cookie --> REST
  UI <-- websocket --> WS
  REST --> AUTH
  WS --> AUTH
  REST --> DB
  WS --> DB
  SHARED -.-> UI
  SHARED -.-> REST
```

It is a pnpm monorepo:

```
apps/
  api/      Express + Prisma REST API and Socket.IO server
    prisma/   schema, migrations, seed data
    src/modules/{auth,hospitals,patients,appointments,reports,prescriptions,chat}
    test/     Vitest + Supertest integration tests against a real Postgres
  web/      React + Vite single-page app
    src/features/{auth,dashboard,appointments,patients,records,chat}
    e2e/      Playwright end-to-end tests
packages/
  shared/   Zod schemas, enums and types used by both apps
```

**Data model:** `User` (email, password hash, role) has one `Patient` or one `Hospital` profile. A patient belongs to a hospital. `Appointment`, `MedicalReport`, `Prescription` and `Conversation` each reference both the patient and the hospital, and `Message` belongs to a conversation. See [`schema.prisma`](apps/api/prisma/schema.prisma).

In production the API also serves the built React app, so the browser talks to a single origin and the session cookie never has to cross sites.

## API overview

| Method     | Path                                          | Who      | Description                               |
| ---------- | --------------------------------------------- | -------- | ----------------------------------------- |
| POST       | `/api/auth/register/patient`                  | public   | Create a patient account                  |
| POST       | `/api/auth/register/hospital`                 | public   | Create a hospital account                 |
| POST       | `/api/auth/login` · `/logout` · `/logout-all` | any      | Session management                        |
| GET        | `/api/auth/me`                                | any      | Current user                              |
| GET        | `/api/hospitals`                              | public   | Hospitals to register with                |
| GET        | `/api/hospitals/me/stats`                     | hospital | Dashboard figures                         |
| GET        | `/api/patients` · `/api/patients/:id`         | hospital | Search and view patients                  |
| GET / POST | `/api/appointments`                           | both     | List (filter by status) / request         |
| PATCH      | `/api/appointments/:id/status`                | both     | Status change, checked against role rules |
| GET / POST | `/api/reports`                                | both     | List / create (hospital)                  |
| GET / POST | `/api/prescriptions`                          | both     | List / create (hospital)                  |
| PATCH      | `/api/prescriptions/:id/status`               | hospital | Mark a prescription completed             |
| GET / POST | `/api/conversations`                          | both     | List / start a conversation               |
| GET / POST | `/api/conversations/:id/messages`             | both     | Cursor-paginated history / send           |

Errors always look like `{ "error": { "code": "BAD_REQUEST", "message": "Validation failed", "details": { "email": ["Enter a valid email address"] } } }`.

## Running locally

Requirements: Node.js 22+, pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
docker compose up -d db                 # PostgreSQL on localhost:5432
cp apps/api/.env.example apps/api/.env
pnpm db:migrate                         # apply migrations
pnpm db:seed                            # demo hospitals, patients and data
pnpm dev                                # API on :4000, web on http://localhost:5173
```

To run the production image instead: `docker compose --profile full up --build`, then open http://localhost:4000.

## Testing

```bash
pnpm test        # Vitest: API integration tests (real Postgres), shared rules, React components
pnpm test:e2e    # Playwright: full patient + hospital journey in two browsers, incl. live chat
pnpm lint && pnpm typecheck && pnpm format:check
```

The e2e suite registers a new hospital and patient, books an appointment, has the hospital confirm it and add a report and prescription, then checks that both sides receive chat messages in real time.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs formatting, lint, type checks, unit/integration tests, the production build and the Playwright suite against a Postgres service on every push and pull request.

## Deployment

The repo includes a [`Dockerfile`](Dockerfile) and a [Render blueprint](render.yaml) that create the web service and a managed PostgreSQL database. Migrations run on start.

| Variable        | Purpose                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`  | PostgreSQL connection string                                                                                        |
| `JWT_SECRET`    | At least 16 characters; generated by the Render blueprint                                                           |
| `CORS_ORIGINS`  | Comma-separated allowed origins                                                                                     |
| `COOKIE_SECURE` | Defaults to `true` in production                                                                                    |
| `TRUST_PROXY`   | Reverse-proxy hops in front of the API: `1` on Render, `0` when exposed directly. Needed for per-client rate limits |

## History

eMedik started in August 2021 as a week-8 bootcamp assignment built with Express, EJS templates and MongoDB. This version is a ground-up rewrite with a React client, a typed REST + WebSocket API, a relational schema, and automated tests. The original code is still in the Git history.
