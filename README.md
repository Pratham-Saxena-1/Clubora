# Clubora

A full-stack campus club, event, recruitment, ticketing, and verifiable certificate management platform built with **React 19**, **Vite**, **Express 5**, and **MongoDB**.

Clubora connects **Club Hosts** and **Students** inside one unified workspace covering public club profiles, office-bearer hierarchies, past event showcases, custom dynamic forms, paid/free event ticketing, cryptographic single-use QR gate check-ins, recruitment interview pipelines, multi-script PDF certificates, and scoped support desks.

---

## 📖 Table of Contents

- [✦ Overview](#-overview)
- [⚡ Features Implemented](#-features-implemented)
  - [Club Profiles, Team Hierarchy & Galleries](#club-profiles-team-hierarchy--galleries)
  - [Events, Ticketing & Payment Verification](#events-ticketing--payment-verification)
  - [Single-Use QR Gate Check-In & Ticket Scanner](#single-use-qr-gate-check-in--ticket-scanner)
  - [Recruitment Drives, Custom Form Builder & Interviews](#recruitment-drives-custom-form-builder--interviews)
  - [Multi-Script Certificates & Public Verification](#multi-script-certificates--public-verification)
  - [Support Inbox, Anonymous Ratings & Real-Time Notifications](#support-inbox-anonymous-ratings--real-time-notifications)
- [🏗️ Architecture](#️-architecture)
  - [Service Breakdown](#service-breakdown)
- [📂 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone & Install](#1-clone--install)
  - [2. Configure Environment](#2-configure-environment)
  - [3. Start Backend & Frontend](#3-start-backend--frontend)
  - [4. Open Locally](#4-open-locally)
- [🔒 Security Model](#-security-model)
- [📡 API Reference](#-api-reference)
  - [Health (`/api/health`)](#health-apihealth)
  - [Authentication (`/api/auth`)](#authentication-apiauth)
  - [Users & Settings (`/api/users`)](#users--settings-apiusers)
  - [Clubs, Members & Galleries (`/api/clubs`)](#clubs-members--galleries-apiclubs)
  - [Events, Registrations & QR Check-In (`/api/events`)](#events-registrations--qr-check-in-apievents)
  - [Recruitments & Applications (`/api/recruitments`, `/api/applications`)](#recruitments--applications-apirecruitments-apiapplications)
  - [Dynamic Forms (`/api/forms`)](#dynamic-forms-apiforms)
  - [Certificates (`/api/certificates`)](#certificates-apicertificates)
  - [Support & Notifications (`/api/support`, `/api/notifications`)](#support--notifications-apisupport-apinotifications)
- [🎟️ Ticketing, QR Check-In & Certificate Pipeline](#️-ticketing-qr-check-in--certificate-pipeline)
- [☁️ CI/CD & Deployment (Render + Vercel)](#️-cicd--deployment-render--vercel)
- [🗄️ Database](#️-database)
- [🛠️ Tech Stack](#️-tech-stack)
- [📜 Scripts & Testing](#-scripts--testing)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✦ Overview

Clubora separates campus workflows into two dedicated, role-protected portals backed by one Express API and MongoDB database:

- **Host Portal (`/host/*`)**: Manage club profile details, upload a custom club logo, organize office bearers by hierarchy level, publish past event photo albums, launch free or paid events with capacity limits and custom registration forms, approve payment proofs, scan QR entry passes with webcam or uploaded files, manage recruitment vacancies/interviews, export filtered ledgers to `.xlsx`, issue single or bulk PDF certificates, and reply to student support tickets.
- **Student Portal (`/student/*`)**: View upcoming/past schedules and digital QR tickets at a glance, monitor recruitment application status and interview rooms/links, discover campus events and clubs, apply with custom forms and attachments, rate attended events, submit scoped club support inquiries, and download/verify/delete earned certificates.
- **Public Views (`/`, `/login`, `/signup`, `/verify/certificate/:id`)**: Session-aware animated intro (`CluboraIntro`), landing showcase (`LandingPage`), role-aware authentication, and public certificate verification pages with LinkedIn "Add to profile" integration.

---

## ⚡ Features Implemented

### Club Profiles, Team Hierarchy & Galleries
- Full club registration and live profile editing (`PUT /api/clubs/:id`) covering categories, description, established year, contact number, Instagram handle, and club logo upload.
- Multi-level office-bearer hierarchy (`teamMembers`) with optional member photos and detail modals across both Host and Student club views.
- Past event showcase albums (`galleries`) with cover thumbnails, multi-photo batch uploads (up to 10 images per request), lightbox viewing, and photo/album deletion with automatic disk cleanup.
- Batched member and active-event aggregation (`enrichClubs`) eliminating N+1 queries on directory listing.

### Events, Ticketing & Payment Verification
- Free and paid event creation (`isPaid`, `fee >= 0`) with optional capacity limits (`capacity >= 1`) and seat allocation.
- Paid registration workflow with screenshot proof upload, host inspection in **Registration Ledger**, one-click payment verification (`PUT /api/events/registrations/:id/payment`), and automatic HMAC-signed QR ticket attachment.
- Filtered Excel `.xlsx` export for both registrations (`clubora_registrations.xlsx`) and recruitment applicants (`clubora_applicants.xlsx`), including flattened dynamic form answers.

### Single-Use QR Gate Check-In & Ticket Scanner
- Real-time camera QR scanning (`html5-qrcode`) plus fallback upload decoding (`pngjs`, `jpeg-js`, `jsqr`, `pdfjs-dist`) for image and PDF passes.
- Atomic MongoDB check-in (`findOneAndUpdate` guarding `attended: { $ne: true }`) ensuring each QR pass can be scanned **once**; duplicate scans cleanly return HTTP `409 ALREADY_CHECKED_IN` with original check-in timestamp.

### Recruitment Drives, Custom Form Builder & Interviews
- Reusable `FormBuilder` supporting 11 field types (`short_answer`, `long_answer`, `email`, `phone`, `number`, `dropdown`, `multiple_choice`, `checkboxes`, `date`, `url`, `file_upload`), required validation (including non-empty required checkbox groups), and multi-file attachment preservation.
- Vacancy management (`Open` / `Closed` + deadline enforcement and `type` persistence), multi-stage candidate statuses (`Pending`, `Shortlisted`, `Not Shortlisted`, `Interview Scheduled`, `Interviewed`, `Hired`, `Not Hired`, `Accepted`, `Rejected`), and interview scheduling with student notifications and appointment visibility.

### Multi-Script Certificates & Public Verification
- Server-side PDF certificate generator (`pdf-lib` + `fontkit`) embedding cached **Noto Sans** (Regular, Bold, Italic) and **Noto Sans Devanagari** fonts so English and Unicode Hindi titles (e.g., `HAC कला उत्सव`) render cleanly alongside the club logo and verification QR code.
- Public `/verify/certificate/:id` verification endpoint (`GET /api/certificates/verify/:id`) returning public credential metadata with private student contact fields (`email`, `profilePic`) stripped, plus direct LinkedIn certification prefill links.
- Students can delete earned certificates from their dashboard collection without leaving orphaned registration references.

### Support Inbox, Anonymous Ratings & Real-Time Notifications
- Scoped club support ticketing (`POST /api/support`) with unique uppercase ticket references, bidirectional message threads, status resolution (`Open` / `Resolved`), and strict participant/host authorization.
- Event-gated anonymous feedback (`Ticket` with `type: 'Feedback'`): restricted to attended participants, deduplicated per student + event via a unique partial MongoDB index, and aggregated cleanly by star counts (`1`–`5`) for hosts without exposing student identities or raw text comments.
- Top-bar notification polling (automatically paused when `document.hidden` is true), interactive event calendar popovers, and live `HeaderSearch` across clubs, events, vacancies, and organizers.

---

## 🏗️ Architecture

Clubora uses a split client-server architecture: a route-split **React + Vite** single-page application served statically (with custom HTTP `404` middleware/rewrites) communicating over HTTPS/JSON and multipart requests with an **Express 5** REST API backed by **MongoDB**.

```mermaid
flowchart LR
    U[Browser / Mobile Client] -->|HTTPS + Bearer JWT / Refresh Cookie| FE[React 19 SPA - Vite / Vercel]
    FE -->|/api/* REST & FormData| API[Express 5 API - Node / Render]
    FE -->|/uploads/* Signed HMAC URL or JWT| UPLOADS[Local Upload Storage + Access Guard]
    API -->|Mongoose 9| DB[(MongoDB Atlas / Local)]
    API -->|qrcode + pdf-lib + fontkit| PDF[QR Passes & Unicode PDF Certificates]
    API -.->|Reads / Validates| UPLOADS
```

### Service Breakdown

| Layer | Responsibility | Key Entrypoints |
| --- | --- | --- |
| **Frontend SPA** | Code-split Student & Host portals, dynamic forms, QR camera scanner UI, Excel `.xlsx` exports, accessibility & responsive layouts | [App.jsx](frontend/src/App.jsx), [axios.js](frontend/src/api/axios.js), [vite.config.js](frontend/vite.config.js) |
| **Express API** | Auth cookies & rotation, Zod request validation, Multer magic-byte uploads, HMAC file URL signing, PDF/QR generation | [index.js](backend/src/index.js), [authController.js](backend/src/controllers/authController.js), [eventController.js](backend/src/controllers/eventController.js) |
| **MongoDB Layer** | 12 Mongoose schemas with partial/compound unique indexes, batch aggregations, and cascading cleanup | [accountCleanup.js](backend/src/utils/accountCleanup.js), [schemaIndexes.test.js](backend/test/schemaIndexes.test.js) |
| **CI/CD Pipeline** | Automated syntax checks, linting, unit tests, production bundle verification, and Render + Vercel deploys | [ci-cd.yml](.github/workflows/ci-cd.yml), [render.yaml](render.yaml), [vercel.json](frontend/vercel.json) |

---

## 📂 Project Structure

```text
Clubora/
├── .github/
│   └── workflows/
│       └── ci-cd.yml                     # Backend CI, Frontend CI, Render & Vercel CD
├── backend/
│   ├── .env.example                      # Backend environment template
│   ├── package.json                      # Express 5 API scripts & dependencies
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                     # Mongoose connection helper
│   │   │   └── env.js                    # Production env secret/CORS validation
│   │   ├── controllers/                  # Route business logic (auth, clubs, events, forms, etc.)
│   │   ├── middleware/                   # auth, upload (magic bytes), validate, errorHandler, 404
│   │   ├── models/                       # 12 Mongoose schemas & indexes
│   │   ├── routes/                       # Express routers + Zod schemas
│   │   ├── utils/                        # PDF generator, QR helper, fileAccess HMAC, cleanup
│   │   └── index.js                      # Express app & server startup
│   └── test/                             # 12 node:test backend & security suites (46 tests)
├── frontend/
│   ├── .env.example                      # Frontend API origin template
│   ├── .oxlintrc.json                    # Oxlint rules
│   ├── index.html                        # App HTML shell
│   ├── package.json                      # React 19 + Vite 8 scripts & dependencies
│   ├── public/                           # favicon.svg and 404.html
│   ├── vercel.json                       # Vercel Vite build config
│   ├── vite.config.js                    # Vite dev/preview HTTP 404 plugin & Rolldown chunk splitting
│   ├── src/
│   │   ├── api/                          # Axios client + single-flight token refresh interceptor
│   │   ├── assets/                       # WebP landscape artwork
│   │   ├── components/                   # Portals, FormBuilder, HeaderSearch, HostModal, Intro, etc.
│   │   ├── context/                      # Auth, Sidebar, Theme, and Toast providers
│   │   ├── data/                         # Student schedule & certificate selectors
│   │   ├── layouts/                      # HostLayout and StudentLayout
│   │   ├── pages/                        # Public, Host, and Student route views
│   │   └── utils/                        # introStorage, authStorage, routing, formatters, qrScanner
│   └── test/                             # 7 node:test frontend suites (19 tests)
├── render.yaml                           # Render web service specification
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `>=20.19.0` (`engines.node` in both `package.json` files)
- **MongoDB** (Local instance or MongoDB Atlas connection URI)

### 1. Clone & Install

```bash
git clone https://github.com/Pratham-Saxena-1/Clubora.git
cd Clubora
```

Install backend and frontend dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
CORS_ORIGIN=http://localhost:5173
```

Optional backend variables:
- `QR_SECRET` — Dedicated HMAC key for QR tokens & signed `/uploads/*` URLs (falls back to `JWT_ACCESS_SECRET`).
- `FRONTEND_URL` — Fallback allowed CORS origin alongside `CORS_ORIGIN`.

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Start Backend & Frontend

Run the API in one terminal:

```bash
cd backend
npm run dev
```

Run the Vite development server in a second terminal:

```bash
cd frontend
npm run dev
```

### 4. Open Locally

- **Frontend App**: `http://localhost:5173`
- **Backend API & Health Check**: `http://localhost:5000/api/health`

*(Note: `backend/uploads/` is gitignored and created automatically on first upload or certificate generation.)*

---

## 🔒 Security Model

- **Authentication & Revocation**: Short-lived JWT access tokens (`Authorization: Bearer`) paired with rotating refresh tokens in `HttpOnly` cookies (`SameSite=None; Secure` in production for cross-origin Vercel + Render) and server-side `tokenVersion` invalidation on password change and logout.
- **Password & Account Safety**: `bcrypt` password hashing, strict current-password + matching-email verification before account deletion, and full cascade cleanup (`removeAccountData`) preserving public credential provenance (`issuerName`, `eventTitle`) for issued certificates.
- **Authorization & Input Validation**: Role checks (`authorize('Host' | 'Student')`) and ownership lookups (`authorizeOwner`) on mutations; Zod v4 schemas via `validate` / `validateQuery`; Express 5 read-only `req.query` handling via `req.validatedQuery`; ReDoS metacharacter escaping (`escapeRegex`) on club search.
- **Upload & File Access Controls**: SVG uploads blocked (`image/svg+xml` disallowed); canonical MIME-derived extensions; 5 MB / 10-file limits; post-upload `detectMagicMime` verification (`fileAccess` / `upload.js`) discarding spoofed files; private `/uploads/*` prefixes (`/uploads/resumes/`, `/uploads/event-qr/`, `/uploads/paymentScreenshot-`, `/uploads/file*`) gated behind timed HMAC `?exp=&sig=` signatures or Bearer JWT with `X-Content-Type-Options: nosniff` and sandbox CSP headers.
- **HTTP Hardening**: `helmet`, `trust proxy`, tiered `express-rate-limit` on `/api/auth`, `/api/certificates/verify`, and `/api/*`, explicit `CORS_ORIGIN` checks in production, and masked `500` error messages in production.

---

## 📡 API Reference

All routes are mounted under `/api` in [index.js](backend/src/index.js). Authenticated endpoints require a Bearer JWT; `Host` / `Student` indicates role restriction.

### Health (`/api/health`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns HTTP `200` (`connected`) or `503` (`disconnected`) with DB status and uptime |

### Authentication (`/api/auth`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Register a `Student` or `Host` account; sets refresh cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user; returns access token + sets refresh cookie |
| `POST` | `/api/auth/refresh` | Refresh Cookie | Rotate refresh cookie and issue a fresh access token |
| `POST` | `/api/auth/logout` | Refresh Cookie | Clear cookie and atomically revoke current `tokenVersion` |

### Users & Settings (`/api/users`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/users/:id` | Self | Fetch own profile (excluding password hash & tokenVersion) |
| `PUT` | `/api/users/:id` | Self | Update name, contact number, and `settings` (`regNumber`, `department`, etc.) |
| `POST` | `/api/users/:id/profile-pic` | Self | Upload and replace profile picture |
| `PUT` | `/api/users/:id/password` | Self | Verify current password, update password, and bump `tokenVersion` |
| `DELETE` | `/api/users/:id` | Self | Verify email + password, delete account, and cascade-clean associated records |

### Clubs, Members & Galleries (`/api/clubs`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/clubs` | Public | List clubs with batched member & active-event counts (`?search=`) |
| `GET` | `/api/clubs/my-club` | Authenticated | Fetch the signed-in host's club |
| `GET` | `/api/clubs/:id` | Public | Fetch single club details |
| `POST` | `/api/clubs` | Host | Create club profile |
| `PUT` | `/api/clubs/:id` | Club Owner | Update club profile details |
| `POST` | `/api/clubs/:id/logo` | Club Owner | Upload/replace club logo |
| `POST` / `DELETE` | `/api/clubs/:id/team-members` (`/:memberId`) | Club Owner | Add or remove hierarchy office bearers & photos |
| `GET` / `POST` / `DELETE` | `/api/clubs/:id/members` (`/:userId`) | Club Owner | View, add, or remove club student memberships |
| `POST` / `DELETE` | `/api/clubs/:id/galleries` (`/:galleryId`, `.../images`) | Club Owner | Create albums, delete galleries, or add/remove gallery photos |

### Events, Registrations & QR Check-In (`/api/events`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/events` (`/:id`) | Public | Browse campus events (`?clubId=`) with capacity `isFull` indicators |
| `POST` / `PUT` / `DELETE` | `/api/events` (`/:id`) | Host / Owner | Create (with optional cover image & form), update, or delete events |
| `POST` | `/api/events/:id/gallery` | Event Owner | Append event gallery images |
| `GET` | `/api/events/registrations/student/me` | Student | List student registrations, synced certificates & signed file URLs |
| `GET` | `/api/events/registrations/club` | Host | List registrations across host's clubs |
| `GET` | `/api/events/:id/registrations` | Event Owner | List registrations for a single event |
| `POST` | `/api/events/:id/register` | Student | Register for events without an attached form |
| `PUT` | `/api/events/registrations/:id/payment` | Reg Owner | Approve paid registration & attach HMAC QR entry pass |
| `POST` | `/api/events/:id/check-in` | Event Owner | Single-use atomic QR check-in (rejects duplicate scans cleanly) |
| `POST` / `DELETE` | `/api/events/registrations/:id/qr-ticket` | Reg Owner | Upload replacement QR pass or remove QR pass |
| `POST` | `/api/events/registrations/:id/issue-certificate` | Reg Owner | Issue/reissue single participant PDF certificate |
| `POST` | `/api/events/:id/bulk-certificates` & `/bulk-certificates/all` | Host / Owner | Batch-generate certificates for eligible checked-in attendees |
| `DELETE` | `/api/events/registrations/:id/certificate` & `/:id` | Reg Owner | Remove registration certificate or delete registration + cleanup |

### Recruitments & Applications (`/api/recruitments`, `/api/applications`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/recruitments` (`/:id`, `/club/:clubId`) | Public | List open non-expired roles or full host recruitment history |
| `POST` / `PUT` / `DELETE` | `/api/recruitments` (`/:id`) | Host / Owner | Publish, update, or delete vacancies (cascading applications & resumes) |
| `POST` | `/api/applications` | Student | Apply to role without an attached custom form (optional PDF resume) |
| `GET` | `/api/applications/club` & `/recruitment/:recruitmentId` | Host / Owner | Review club/role applicants and form answers |
| `GET` | `/api/applications/student/:studentId` | Student | Fetch student's submitted applications & interview appointments |
| `PUT` | `/api/applications/:id/status` & `/:id/interview` | App Owner | Update candidate status or schedule interview date, time & location/link |

### Dynamic Forms (`/api/forms`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` / `PUT` | `/api/forms` (`/:id`) | Host | Create or update custom event/recruitment form definitions |
| `GET` | `/api/forms/:id` | Public | Retrieve form schema definition |
| `GET` | `/api/forms/:id/responses` | Host Owner | Retrieve form responses with signed attachment URLs |
| `POST` | `/api/forms/:id/submit` | Student | Validate & submit dynamic form answers/files for an `Event` or `Recruitment` |

### Certificates (`/api/certificates`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/certificates/verify/:id` | Public | Verify credential & return sanitized student/club/event metadata |
| `GET` / `DELETE` | `/api/certificates/student/me` (`/:id`) | Student | List or remove own earned certificate & linked PDF |

### Support & Notifications (`/api/support`, `/api/notifications`)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/support` | Authenticated | Submit club support inquiry or post-attendance `Feedback` rating |
| `GET` | `/api/support/me` | Authenticated | Fetch user's support conversations and feedback records |
| `GET` | `/api/support/all` | Host | Fetch club support tickets + anonymized star-count rating aggregates |
| `POST` | `/api/support/:id/reply` | Ticket Owner / Club Host | Append reply to an inquiry thread |
| `PUT` | `/api/support/:id/resolve` | Host | Resolve an open club support ticket |
| `GET` / `PUT` | `/api/notifications/me` (`/me/read-all`, `/:id/read`) | Authenticated | Poll user notifications and mark single or all items read |

---

## 🎟️ Ticketing, QR Check-In & Certificate Pipeline

```mermaid
sequenceDiagram
    participant S as Student
    participant API as Express API + MongoDB
    participant H as Club Host Scanner

    S->>API: Register (+ FormResponse + Payment Screenshot if paid)
    API->>API: Free event auto-attaches HMAC QR token; Paid awaits host review
    H->>API: PUT /registrations/:id/payment (verify proof)
    API-->>S: Attach qrToken + PNG qrTicket + Notification
    S->>H: Present QR Pass (camera or uploaded image/PDF)
    H->>API: POST /events/:id/check-in { qrToken }
    API->>API: Atomic findOneAndUpdate (attended != true -> attended = true)
    H->>API: POST /events/:id/bulk-certificates
    API->>API: certificateEligible (attended && paymentVerified) -> pdf-lib (Noto Sans + Devanagari)
    API-->>S: Save Certificate + fileUrl -> Public /verify/certificate/:id
```

---

## ☁️ CI/CD & Deployment (Render + Vercel)

Clubora ships with automated workflows in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml), [`render.yaml`](render.yaml), and [`frontend/vercel.json`](frontend/vercel.json):

### Pipeline Stages
1. **Backend CI (`backend-ci`)**: `npm ci` -> `npm run check` (`node --check` on `backend/src/**/*.js`) -> `npm test` (`46` unit tests).
2. **Frontend CI (`frontend-ci`)**: `npm ci` -> `npm run lint` (`oxlint`) -> `npm test` (`19` unit tests) -> `npm run build` (`vite build`) -> uploads `frontend/dist`.
3. **Continuous Deployment (`main` branch pushes / `workflow_dispatch`)**:
   - **Backend (`deploy-backend`)**: Calls `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`) and checks `${BACKEND_URL}/api/health`.
   - **Frontend (`deploy-frontend`)**: Pulls Vercel config, builds with `VITE_API_BASE_URL`, and deploys to Vercel production.

### Required GitHub Settings
- **Secrets**: `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`), `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- **Variables**: `VITE_API_BASE_URL` (deployed API origin), `BACKEND_URL` (health-check base origin).

### Rollback & Backups
- **Backend (Render)**: Render Dashboard -> Service -> **Events / Deploys** -> select the previous healthy deploy -> **Rollback to this deploy**.
- **Frontend (Vercel)**: Vercel Dashboard -> **Deployments** -> select previous verified build -> **Promote to Production** (or `vercel rollback`).
- **Database (MongoDB Atlas)**: Enable continuous backups/snapshots and restore to a snapshot taken before any breaking schema or data change.

---

## 🗄️ Database

12 Mongoose schemas under `backend/src/models/`:

| Model | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `User` | Students & Hosts (`role`, normalized `email`, `tokenVersion`, `settings`) | Unique `email` (`lowercase`, `trim`) |
| `Club` | Campus clubs, categories, `teamMembers[]`, `galleries[]` | Non-unique `{ hostId: 1 }` (allows multi-club hosts) |
| `Membership` | Student-to-club membership records | Unique `{ clubId: 1, userId: 1 }`; `{ userId: 1 }` |
| `Event` | Events with capacity, pricing, schedule & optional `formId` | `{ clubId: 1, dateTime: 1 }`; `capacity >= 1`, `fee >= 0` |
| `EventRegistration` | Event tickets, payment status, QR pass, attendance, certificate URL | Unique `{ eventId: 1, studentId: 1 }`; unique partial `(eventId, seat)` & `(eventId, qrToken)`; `{ studentId: 1 }` |
| `Recruitment` | Open/closed club roles & deadlines | `{ clubId: 1, status: 1 }` |
| `Application` | Candidate applications, statuses & `interview` appointments | Unique `{ recruitmentId: 1, studentId: 1 }`; `{ studentId: 1 }` |
| `Form` / `FormResponse` | Custom form definitions & student answers | `{ clubId: 1 }`; `{ formId: 1 }`, `{ studentId: 1 }` |
| `Certificate` | Verifiable PDF credentials with provenance snapshot fields | Unique partial `{ studentId: 1, eventId: 1 }` (`eventId` ObjectId); `{ clubId: 1 }` |
| `Ticket` | Scoped support threads & anonymous event feedback ratings | Unique partial Feedback `{ userId: 1, eventId: 1 }`; `{ userId: 1, createdAt: -1 }`, `{ clubId: 1, createdAt: -1 }` |
| `Notification` | User activity alerts (`event`, `application`, `support`, `system`) | `{ userId: 1, createdAt: -1 }` |

---

## 🛠️ Tech Stack

- **Frontend**: React `19.2`, React Router DOM `7.18`, Vite `8.2`, Axios, Lucide React, `xlsx` (`0.18.5`), `html5-qrcode` (`2.3.8`), Oxlint.
- **Backend**: Node.js `>=20.19`, Express `5.2`, Mongoose `9.9`, Zod `4.4`, `jsonwebtoken`, `bcrypt`, `cookie-parser`, `helmet`, `express-rate-limit`, `multer`, `qrcode`, `pdf-lib`, `fontkit`, `@fontsource/noto-sans`, `@fontsource/noto-sans-devanagari`, `jsqr`, `pngjs`, `jpeg-js`, `pdfjs-dist`.

---

## 📜 Scripts & Testing

| Scope | Command | Purpose |
| --- | --- | --- |
| Backend | `npm run dev` | Start API server with `nodemon src/index.js` |
| Backend | `npm start` | Start API server with `node src/index.js` |
| Backend | `npm run check` | Syntax-check every `.js` file under `backend/src/` |
| Backend | `npm test` | Run `46` Node test-runner cases (`test/*.test.js`) |
| Frontend | `npm run dev` | Start Vite dev server (proxies `/api` and `/uploads` to `localhost:5000`) |
| Frontend | `npm run lint` | Run `oxlint` across frontend source |
| Frontend | `npm test` | Run `19` Node test-runner cases (`test/*.test.js`) |
| Frontend | `npm run build` | Build split production bundle into `frontend/dist/` |
| Frontend | `npm run preview` | Preview built `frontend/dist/` with HTTP 404 handling |

---

## 🤝 Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Keep changes focused and run verification suites before committing (`backend`: `npm run check && npm test`; `frontend`: `npm run lint && npm test && npm run build`).
3. Open a pull request against `main`.

---

## 📄 License

Licensed under the MIT License.
