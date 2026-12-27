<div align="center">
  <img src="docs/clubora-banner.png" alt="Clubora — Campus Club, Event & Recruitment Platform" width="100%" />

  <br /><br />

  <img src="docs/badges/nodejs.png" alt="Node.js >= 20.19" height="28" />
  <img src="docs/badges/react.png" alt="React 19" height="28" />
  <img src="docs/badges/vite.png" alt="Vite 8" height="28" />
  <img src="docs/badges/express.png" alt="Express 5" height="28" />
  <img src="docs/badges/mongodb.png" alt="MongoDB Mongoose 9" height="28" />
  <br />
  <img src="docs/badges/zod.png" alt="Zod Validation" height="28" />
  <img src="docs/badges/deploy.png" alt="Render and Vercel" height="28" />
  <img src="docs/badges/license.png" alt="MIT License" height="28" />

  <br /><br />

  <h3>Run every club. Welcome every student.</h3>
  <p>
    Club profiles, custom registration and recruitment forms, single-use QR check-ins, and verifiable PDF certificates — unified in one composed workspace.
  </p>
</div>

### 📖 Table of Contents

- **✦ Overview**
- **📸 UI / UX Showcase**
- **⚡ Features Implemented**
  - Club Profiles, Team Hierarchy & Galleries
  - Events, Ticketing & Payment Verification
  - Single-Use QR Gate Check-In & Ticket Scanner
  - Recruitment Drives, Custom Form Builder & Interviews
  - Multi-Script Certificates & Public Verification
  - Support Inbox, Anonymous Ratings & Real-Time Notifications
- **🏗️ Architecture**
  - Service Breakdown
- **📂 Project Structure**
- **🚀 Getting Started**
  - Prerequisites
  - 1. Clone & Install
  - 2. Configure Environment
  - 3. Start Backend & Frontend
  - 4. Open Locally
- **🔒 Security Model**
- **📡 API Reference**
  - Auth & Users (`/api/auth`, `/api/users`)
  - Clubs, Members & Galleries (`/api/clubs`)
  - Events, Registrations, QR & Certificates (`/api/events`, `/api/certificates`)
  - Recruitments, Applications & Forms (`/api/recruitments`, `/api/applications`, `/api/forms`)
  - Support, Notifications & Health (`/api/support`, `/api/notifications`, `/api/health`)
- **🎟️ Ticketing, QR Check-In & Certificate Pipeline**
- **☁️ CI/CD & Deployment (Render + Vercel)**
- **🗄️ Database**
- **🛠️ Tech Stack**
- **📜 Scripts & Testing**
- **🤝 Contributing**
- **📄 License**

---

## ✦ Overview

Clubora separates campus operations into two dedicated, role-protected portals backed by one **Express 5** API and **MongoDB** database:

- **Host Portal (`/host/*`)**: Manage club profile details, upload a custom club logo, organize office bearers by hierarchy level, publish past event photo albums, launch free or paid events with capacity limits and custom registration forms, verify payment proofs, scan QR entry passes with camera or uploaded files, manage recruitment vacancies/interviews, export filtered ledgers to `.xlsx`, issue single or bulk PDF certificates, and reply to student support tickets.
- **Student Portal (`/student/*`)**: View upcoming/past schedules and digital QR tickets at a glance, track recruitment application statuses and interview details, discover campus events and clubs, apply using custom forms and attachments, submit ratings for attended events, open scoped club support inquiries, and download, verify, or remove earned certificates.
- **Public Views (`/`, `/login`, `/signup`, `/verify/certificate/:id`)**: Session-aware animated intro (`CluboraIntro`), landing showcase (`LandingPage`), role-aware authentication, and public certificate verification pages with LinkedIn "Add to profile" integration.

---

## 📸 UI / UX Showcase

### 1. Landing Hero & Interactive Temple Curtain
Editorial paper palette, inked landscape artwork, interactive beaded pavilion curtain (`TempleCurtain`), and clear entry points for Club Hosts and Students.

![Clubora Landing Hero](docs/screenshots/landing-hero.jpg)

### 2. Guided Dual-Portal Workflow
Role-switched step-by-step walkthrough toggling seamlessly between **Club hosts** and **Students**.

![Clubora Dual-Portal Workflow](docs/screenshots/workflow-portals.jpg)

### 3. Feature Architecture Explorer
Category-filtered capability explorer covering club profiles, event ticketing, recruitment forms, single-use QR check-ins, certificates, and support feedback.

![Clubora Feature Showcase](docs/screenshots/features-showcase.jpg)

---

## ⚡ Features Implemented

### Club Profiles, Team Hierarchy & Galleries
- Full club registration and live profile editing (`PUT /api/clubs/:id`) covering categories, description, established year, contact number, Instagram handle, and club logo uploads.
- Multi-level office-bearer hierarchy (`teamMembers`) with optional member photos and detail modals across both Host and Student club views.
- Past event showcase albums (`galleries`) with cover thumbnails, multi-photo batch uploads (up to 10 images per request), lightbox browsing, and automatic disk file retirement on delete.
- Batched member and active-event aggregation (`enrichClubs`) eliminating N+1 queries on directory listing.

### Events, Ticketing & Payment Verification
- Free and paid event creation (`isPaid`, `fee >= 0`) with optional capacity bounds (`capacity >= 1`) and seat tracking.
- Paid registration flow with screenshot proof upload, host review in **Registration Ledger**, one-click payment verification (`PUT /api/events/registrations/:id/payment`), and automatic HMAC-signed QR pass generation.
- Filtered Excel `.xlsx` export for both registrations (`clubora_registrations.xlsx`) and recruitment applicants (`clubora_applicants.xlsx`), including flattened form responses.

### Single-Use QR Gate Check-In & Ticket Scanner
- Real-time camera QR scanning (`html5-qrcode`) plus server-side image and PDF ticket decoding (`pngjs`, `jpeg-js`, `jsqr`, `pdfjs-dist`).
- Atomic MongoDB check-in (`findOneAndUpdate` guarding `attended != true`) ensuring each QR pass can be scanned **once**; repeat scans return HTTP `409 ALREADY_CHECKED_IN` with the original check-in timestamp.

### Recruitment Drives, Custom Form Builder & Interviews
- Reusable `FormBuilder` supporting 11 field types (`short_answer`, `long_answer`, `email`, `phone`, `number`, `dropdown`, `multiple_choice`, `checkboxes`, `date`, `url`, `file_upload`), required checkbox validation, and multi-file attachment preservation.
- Vacancy management (`Open` / `Closed`, deadline cutoffs, `type` persistence), multi-stage candidate statuses (`Pending`, `Shortlisted`, `Not Shortlisted`, `Interview Scheduled`, `Interviewed`, `Hired`, `Not Hired`, `Accepted`, `Rejected`), and interview scheduling with student notifications.

### Multi-Script Certificates & Public Verification
- PDF certificate generator (`pdf-lib` + `fontkit`) with cached **Noto Sans** (Regular, Bold, Italic) and **Noto Sans Devanagari** fonts so English and Unicode Hindi titles (e.g., `HAC कला उत्सव`) render cleanly with the club logo and verification QR code.
- Public `/verify/certificate/:id` verification endpoint returning sanitized credential metadata (private student `email` and `profilePic` stripped), plus LinkedIn credential prefill links and student certificate removal.

### Support Inbox, Anonymous Ratings & Real-Time Notifications
- Scoped club support ticketing (`POST /api/support`) with unique uppercase references, bidirectional replies, resolution controls, and participant/host access checks.
- Event-gated anonymous feedback (`Ticket` with `type: 'Feedback'`): restricted to attended registrants, deduplicated per student + event via a unique partial MongoDB index, and aggregated strictly by star counts (`1`–`5`) for hosts without exposing student identities or raw text comments.
- Notification polling (paused automatically while `document.hidden` is true), interactive calendar popovers, and unified `HeaderSearch` across clubs, events, vacancies, and organizers.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["Browser / Mobile Client"] -->|HTTPS, Bearer JWT and Cookies| FE["React 19 SPA (Vite / Vercel)"]
    FE -->|/api/* REST and FormData| API["Express 5 API (Node / Render)"]
    FE -->|/uploads/* Signed HMAC URL or JWT| UPLOADS["Local Upload Storage + Access Guard"]
    API -->|Mongoose 9| DB[("MongoDB Atlas / Local")]
    API -->|qrcode + pdf-lib + fontkit| PDF["QR Passes and Unicode Certificates"]
    API -.->|Reads and Validates| UPLOADS
```

### Service Breakdown

| Layer | Responsibility | Key Entrypoints |
| --- | --- | --- |
| **Frontend SPA** | Code-split Student & Host portals, dynamic forms, QR scanner UI, `.xlsx` exports, accessibility & responsive layout | `frontend/src/App.jsx`, `frontend/src/api/axios.js`, `frontend/vite.config.js` |
| **Express API** | Cookie/JWT auth, Zod validation, Multer magic-byte upload checks, HMAC file URL signing, PDF/QR generation | `backend/src/index.js`, `backend/src/controllers/authController.js`, `backend/src/controllers/eventController.js` |
| **MongoDB Layer** | 12 Mongoose schemas with partial/compound unique indexes, batch aggregations, and cascade file cleanup | `backend/src/utils/accountCleanup.js`, `backend/test/schemaIndexes.test.js` |
| **CI/CD Pipeline** | Automated syntax checks, linting, unit tests, production bundle verification, and Render + Vercel deploys | `.github/workflows/ci-cd.yml`, `render.yaml`, `frontend/vercel.json` |

---

## 📂 Project Structure

```text
Clubora/
├── .github/
│   └── workflows/
│       └── ci-cd.yml                     # Backend CI, Frontend CI, Render & Vercel CD
├── docs/
│   ├── badges/                           # Self-hosted tech stack badge assets
│   ├── screenshots/                      # UI/UX showcase screenshots for README
│   └── clubora-banner.png                # Repository README hero banner
├── backend/
│   ├── .env.example                      # Backend environment template
│   ├── package.json                      # Express 5 API scripts & dependencies
│   ├── src/
│   │   ├── config/                       # DB connection & production env validation
│   │   ├── controllers/                  # API business logic (auth, clubs, events, forms, support)
│   │   ├── middleware/                   # auth, upload (magic bytes), validate, errorHandler, 404
│   │   ├── models/                       # 12 Mongoose schemas & indexes
│   │   ├── routes/                       # Express routers & Zod validation schemas
│   │   ├── utils/                        # Certificate PDF, QR helper, fileAccess HMAC, cleanup
│   │   └── index.js                      # Express app & server entrypoint
│   └── test/                             # 12 node:test backend & security suites (46 tests)
├── frontend/
│   ├── .env.example                      # Frontend API origin template
│   ├── .oxlintrc.json                    # Oxlint config
│   ├── index.html                        # App HTML shell
│   ├── package.json                      # React 19 + Vite 8 scripts & dependencies
│   ├── public/                           # favicon.svg & 404.html
│   ├── vercel.json                       # Vercel Vite build config
│   ├── vite.config.js                    # Dev/preview HTTP 404 plugin & Rolldown chunk splitting
│   ├── src/
│   │   ├── api/                          # Axios client + single-flight token refresh interceptor
│   │   ├── assets/                       # WebP landscape artwork
│   │   ├── components/                   # Portals, FormBuilder, HeaderSearch, HostModal, Intro
│   │   ├── context/                      # Auth, Sidebar, Theme & Toast providers
│   │   ├── data/                         # Schedule & certificate selectors
│   │   ├── layouts/                      # HostLayout & StudentLayout
│   │   ├── pages/                        # Public, Host & Student route pages
│   │   └── utils/                        # introStorage, authStorage, routing, formatters, qrScanner
│   └── test/                             # 7 node:test frontend suites (19 tests)
├── render.yaml                           # Render web service spec
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `>=20.19.0` (matching `engines.node` in both `package.json` files)
- **MongoDB** (Local instance or MongoDB Atlas connection URI)

### 1. Clone & Install

```bash
git clone https://github.com/Pratham-Saxena-1/Clubora.git
cd Clubora
```

Install dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment

Create `backend/.env` based on `backend/.env.example`:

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
- `QR_SECRET` — Dedicated HMAC key for QR tokens and signed `/uploads/*` URLs (falls back to `JWT_ACCESS_SECRET`).
- `FRONTEND_URL` — Additional allowed CORS origin alongside `CORS_ORIGIN`.

Create `frontend/.env` based on `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Start Backend & Frontend

Backend (Terminal 1):

```bash
cd backend
npm run dev
```

Frontend (Terminal 2):

```bash
cd frontend
npm run dev
```

### 4. Open Locally

- **Frontend App**: `http://localhost:5173`
- **Backend API & Health**: `http://localhost:5000/api/health`

*(Note: `backend/uploads/` is gitignored and created automatically when uploading files or generating PDF certificates.)*

---

## 🔒 Security Model

- **Authentication & Revocation**: Short-lived JWT access tokens (`Authorization: Bearer`) + rotating refresh tokens in `HttpOnly` cookies (`SameSite=None; Secure` in production) + server-side `tokenVersion` checks on password updates and logout.
- **Account & Password Protection**: `bcrypt` hashing, explicit email + current-password confirmation on account deletion, and full cascade file/record removal (`removeAccountData`) while retaining public certificate provenance.
- **Authorization & Validation**: Role checks (`authorize('Host' | 'Student')`), resource ownership middleware (`authorizeOwner`) run prior to upload writes where IDs exist, Zod v4 validation (`validate`, `validateQuery` via `req.validatedQuery`), and ReDoS metacharacter escaping (`escapeRegex`).
- **Upload & Static Access Controls**: Disallowed `image/svg+xml`, MIME-enforced extensions, 5 MB / 10-file limits, post-upload `detectMagicMime` verification discarding spoofed files, and timed HMAC-signed `/uploads/*` links (`?exp=&sig=` or Bearer JWT) for private resumes, tickets, payment screenshots, and attachments with `X-Content-Type-Options: nosniff` + sandbox CSP.
- **HTTP Hardening**: `helmet`, `trust proxy`, 3-tier `express-rate-limit` (`/api/auth`, `/api/certificates/verify`, `/api/*`), strict production `CORS_ORIGIN` allowlisting, and masked `500` responses in production.

---

## 📡 API Reference

Core resource endpoints mounted under `/api` in `backend/src/index.js`:

### Auth & Users (`/api/auth`, `/api/users`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup`, `/login` | Public | Register or authenticate user and set `HttpOnly` refresh cookie |
| `POST` | `/api/auth/refresh`, `/logout` | Refresh Cookie | Rotate refresh cookie or revoke active `tokenVersion` |
| `GET`, `PUT`, `DELETE` | `/api/users/:id` | Self | Read/update profile details (`settings`) or verify credentials to delete account |
| `POST`, `PUT` | `/api/users/:id/profile-pic`, `/password` | Self | Replace profile image or update password (bumps `tokenVersion`) |

### Clubs, Members & Galleries (`/api/clubs`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/clubs`, `/my-club`, `/:id` | Public / Host | Browse directory (`?search=`, batched counts), host's club, or single club |
| `POST`, `PUT` | `/api/clubs`, `/:id`, `/:id/logo` | Host / Owner | Create club, update club details, or replace club logo |
| `POST`, `DELETE` | `/api/clubs/:id/team-members` (`/:memberId`) | Club Owner | Add or remove hierarchy office bearers and member portraits |
| `GET`, `POST`, `DELETE` | `/api/clubs/:id/members` (`/:userId`) | Club Owner | Manage club student memberships |
| `POST`, `DELETE` | `/api/clubs/:id/galleries` (`/:galleryId`, `.../images`) | Club Owner | Create albums or add/delete gallery photos |

### Events, Registrations, QR & Certificates (`/api/events`, `/api/certificates`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/events` (`/:id`, `/:id/gallery`) | Public / Owner | Browse campus events or manage host events & galleries |
| `GET`, `POST` | `/api/events/:id/register`, `/registrations/...` | Student / Host | Register for events or fetch student/club/event registration ledgers |
| `PUT`, `POST`, `DELETE` | `/api/events/registrations/:id/payment`, `/qr-ticket`, `/:id` | Reg Owner | Verify paid screenshot, upload/attach QR pass, or delete registration |
| `POST` | `/api/events/:id/check-in` | Event Owner | Atomic single-use QR gate check-in (`attended: true`) |
| `POST`, `DELETE` | `/api/events/registrations/:id/issue-certificate`, `/events/:id/bulk-certificates` | Host / Owner | Generate single/bulk Unicode PDF certificates or retire registration cert |
| `GET`, `DELETE` | `/api/certificates/verify/:id`, `/student/me`, `/student/:id` | Public / Student | Verify public credential metadata or list/remove student certificates |

### Recruitments, Applications & Forms (`/api/recruitments`, `/api/applications`, `/api/forms`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/recruitments` (`/:id`, `/club/:clubId`) | Public / Owner | Browse open non-expired roles or manage club vacancies |
| `POST`, `GET` | `/api/applications` (`/club`, `/student/:studentId`, `/recruitment/:id`) | Student / Owner | Submit role application or list applications with form answers |
| `PUT` | `/api/applications/:id/status`, `/:id/interview` | App Owner | Advance applicant status or schedule interview date, time & room/link |
| `GET`, `POST`, `PUT` | `/api/forms` (`/:id`, `/:id/responses`, `/:id/submit`) | Public / Host / Student | Create custom forms, inspect host responses, or submit form + uploads |

### Support, Notifications & Health (`/api/support`, `/api/notifications`, `/api/health`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST`, `GET`, `PUT` | `/api/support` (`/me`, `/all`, `/:id/reply`, `/:id/resolve`) | Auth / Host | Submit support/feedback, reply to threads, resolve tickets, or view rating counts |
| `GET`, `PUT` | `/api/notifications/me` (`/me/read-all`, `/:id/read`) | Authenticated | Fetch user notifications and mark read |
| `GET` | `/api/health` | Public | Returns HTTP `200` (`connected`) or `503` (`disconnected`) with DB status |

---

## 🎟️ Ticketing, QR Check-In & Certificate Pipeline

```mermaid
sequenceDiagram
    participant S as Student
    participant API as Express API + MongoDB
    participant H as Club Host Scanner

    S->>API: Register with form answers and payment screenshot
    API->>API: Free event auto-attaches QR pass and paid awaits review
    H->>API: PUT /api/events/registrations/:id/payment
    API-->>S: Generate HMAC qrToken, attach PNG ticket, notify student
    S->>H: Present QR pass via camera or uploaded image/PDF
    H->>API: POST /api/events/:id/check-in with qrToken
    API->>API: Atomic findOneAndUpdate records single-use attendance
    H->>API: POST /api/events/:id/bulk-certificates
    API->>API: Generate Unicode PDF certificate and store Certificate record
    API-->>S: Deliver PDF download and public /verify/certificate/:id link
```

---

## ☁️ CI/CD & Deployment (Render + Vercel)

Clubora ships with automated workflows in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml), [`render.yaml`](render.yaml), and [`frontend/vercel.json`](frontend/vercel.json):

### Pipeline Stages
1. **Backend CI (`backend-ci`)**: `npm ci` -> `npm run check` (`node --check` across `backend/src/`) -> `npm test` (`46` tests).
2. **Frontend CI (`frontend-ci`)**: `npm ci` -> `npm run lint` (`oxlint`) -> `npm test` (`19` tests) -> `npm run build` -> uploads `frontend/dist`.
3. **Continuous Deployment (`main` branch pushes / `workflow_dispatch`)**:
   - **Backend (`deploy-backend`)**: Triggers `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`) and checks `${BACKEND_URL}/api/health`.
   - **Frontend (`deploy-frontend`)**: Pulls Vercel project config, builds with `VITE_API_BASE_URL`, and deploys to Vercel production.

### Required GitHub Settings
- **Secrets**: `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`), `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- **Variables**: `VITE_API_BASE_URL`, `BACKEND_URL`.

### Rollback & Backups
- **Backend (Render)**: Dashboard -> Service -> **Events / Deploys** -> select the previous healthy deploy -> **Rollback to this deploy**.
- **Frontend (Vercel)**: Dashboard -> **Deployments** -> **Promote to Production** on a prior verified build (or `vercel rollback`).
- **Database (MongoDB Atlas)**: Enable continuous backups/snapshots and restore to a point before any breaking change.

---

## 🗄️ Database

12 Mongoose schemas under `backend/src/models/`:

| Model | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `User` | Students & Hosts (`role`, normalized `email`, `tokenVersion`, `settings`) | Unique `email` (`lowercase`, `trim`) |
| `Club` | Campus clubs, categories, `teamMembers[]`, `galleries[]` | Non-unique `{ hostId: 1 }` (allows multi-club hosts) |
| `Membership` | Student-to-club membership records | Unique `{ clubId: 1, userId: 1 }`; `{ userId: 1 }` |
| `Event` | Events with capacity, pricing, schedule & optional `formId` | `{ clubId: 1, dateTime: 1 }`; `capacity >= 1`, `fee >= 0` |
| `EventRegistration` | Event tickets, payment proof/status, QR token/pass, attendance, cert URL | Unique `{ eventId: 1, studentId: 1 }`; unique partial `(eventId, seat)` & `(eventId, qrToken)`; `{ studentId: 1 }` |
| `Recruitment` | Open/closed club roles & deadlines | `{ clubId: 1, status: 1 }` |
| `Application` | Candidate applications, statuses & `interview` appointments | Unique `{ recruitmentId: 1, studentId: 1 }`; `{ studentId: 1 }` |
| `Form` / `FormResponse` | Custom form definitions & student submissions | `{ clubId: 1 }`; `{ formId: 1 }`, `{ studentId: 1 }` |
| `Certificate` | Verifiable PDF credentials with issuer/event provenance fields | Unique partial `{ studentId: 1, eventId: 1 }` (`eventId` ObjectId); `{ clubId: 1 }` |
| `Ticket` | Scoped support threads & anonymous event ratings | Unique partial Feedback `{ userId: 1, eventId: 1 }`; `{ userId: 1, createdAt: -1 }`, `{ clubId: 1, createdAt: -1 }` |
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
| Backend | `npm run check` | Syntax-check all `.js` files under `backend/src/` |
| Backend | `npm test` | Run `46` Node test-runner cases (`test/*.test.js`) |
| Frontend | `npm run dev` | Start Vite dev server (proxies `/api` and `/uploads` to `localhost:5000`) |
| Frontend | `npm run lint` | Run `oxlint` across frontend source |
| Frontend | `npm test` | Run `19` Node test-runner cases (`test/*.test.js`) |
| Frontend | `npm run build` | Build code-split production bundle into `frontend/dist/` |
| Frontend | `npm run preview` | Preview built `frontend/dist/` with HTTP 404 support |

---

## 🤝 Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Keep changes scoped and run verification suites before committing (`backend`: `npm run check && npm test`; `frontend`: `npm run lint && npm test && npm run build`).
3. Open a pull request against `main`.

---

## 📄 License

Licensed under the MIT License.
