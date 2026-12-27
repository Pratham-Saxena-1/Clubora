# Clubora 🚀

A comprehensive club management and recruitment platform built with the MERN stack (MongoDB, Express.js, React, Node.js). 

## 📖 Overview
Clubora streamlines the process of managing university/college clubs, handling recruitments, and building dynamic application forms. With a powerful backend and an intuitive frontend, administrators can effortlessly create recruitment drives, build custom application forms, and manage student responses.

## ✨ Features
- **Dynamic Form Builder**: Create custom forms with various field types.
- **Recruitment Management**: Launch and manage recruitment drives easily.
- **Application Tracking**: View and manage candidate applications.
- **Secure Authentication**: JWT-based authentication with bcrypt password hashing.
- **Data Export**: Export application and registration data to Excel (`xlsx`).
- **File Uploads**: Support for resumes, posters, payment proofs, and ticket attachments via Multer.

## 🏗️ System Architecture
The application follows a standard client-server architecture:

- **Frontend (Client)**: Built with React and Vite. It provides an interactive UI for users and administrators. State management and routing are handled via React Router. It communicates with the backend via RESTful APIs using Axios.
- **Backend (Server)**: A Node.js and Express server that handles business logic, authentication, and API routing.
- **Database**: MongoDB (accessed via Mongoose) is used to store user data, club information, form schemas, and recruitment responses.

```mermaid
graph LR
    A[React Frontend] -->|REST API / JSON| B(Express Backend)
    B -->|Responses| A
    B -->|Mongoose| C[(MongoDB)]
    C -->|Data| B
```

## 💻 Tech Stack

### Frontend
- **Framework**: React 19, Vite
- **Routing**: React Router DOM
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **Utilities**: xlsx, html5-qrcode

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB & Mongoose
- **Authentication**: JSON Web Tokens (JWT), bcrypt
- **Validation**: Zod
- **File Handling**: Multer

---

## 🚀 How to Run Locally

Follow these steps to set up the project on your local machine.

### Prerequisites
- [Node.js](https://nodejs.org/) (`>=20.19.0`, matching `engines.node`)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas URI)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Clubora
```

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Environment Variables:
   Create a `.env` file in the `backend` directory based on `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_ACCESS_SECRET=your_access_secret
   JWT_REFRESH_SECRET=your_refresh_secret
   ACCESS_TOKEN_EXPIRY=15m
   REFRESH_TOKEN_EXPIRY=7d
   CORS_ORIGIN=http://localhost:5173
   ```
   *(Optional: `QR_SECRET` if separate from `JWT_ACCESS_SECRET`.)*
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   *The server should now be running on `http://localhost:5000`.*

### 3. Frontend Setup
1. Open a new terminal and navigate to the frontend directory from the project root:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Environment Variables (if required):
   Create a `.env` file in the `frontend` directory based on `frontend/.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
   *The application should now be accessible at `http://localhost:5173` (or the port Vite provides).*

## 📂 Folder Structure

```text
Clubora/
├── backend/               # Node.js/Express Server
│   ├── src/
│   │   ├── controllers/   # Route controllers (e.g., applicationController)
│   │   ├── models/        # Mongoose schemas (e.g., FormResponse)
│   │   ├── routes/        # API endpoints (e.g., forms, recruitments)
│   │   └── index.js       # Entry point
│   ├── .env               # Environment variables
│   └── package.json       # Backend dependencies
│
└── frontend/              # React/Vite Client
    ├── src/
    │   ├── components/    # Reusable UI components (e.g., FormBuilder)
    │   ├── App.jsx        # Main React component
    │   └── main.jsx       # Entry point
    └── package.json       # Frontend dependencies
```

## 🤝 Contributing
1. Fork the repository
2. Create a new branch (`git checkout -b feature/your-feature-name`)
3. Commit your changes (`git commit -m 'Add some feature'`)
4. Push to the branch (`git push origin feature/your-feature-name`)
5. Open a Pull Request

## 📄 License
This project is licensed under the MIT License.

---

## ⚙️ CI/CD & Deployment

Clubora includes a GitHub Actions pipeline at [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) plus deployment configs for **Vercel** (`frontend/vercel.json`) and **Render** (`render.yaml`).

### Pipeline Stages
1. **Backend CI (`backend-ci`)**: Installs dependencies (`npm ci`), syntax-checks `backend/src/**/*.js` (`npm run check`), and runs unit tests (`npm test`).
2. **Frontend CI (`frontend-ci`)**: Installs dependencies (`npm ci`), lints (`npm run lint`), runs unit tests (`npm test`), builds the production bundle (`npm run build`), and uploads `frontend/dist`.
3. **Continuous Deployment (`main` push / manual dispatch after CI passes)**:
   - **Backend (`deploy-backend`)**: Triggers `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`) and optionally checks `${BACKEND_URL}/api/health`.
   - **Frontend (`deploy-frontend`)**: Builds and deploys `frontend/` to Vercel production.

### Required GitHub Settings
- **Repository Secrets**:
  - Backend: `RENDER_DEPLOY_HOOK_URL` (or `RAILWAY_DEPLOY_HOOK_URL`)
  - Frontend: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
- **Repository Variables (optional)**:
  - `VITE_API_BASE_URL` — Deployed backend origin baked into Vite during CI/CD builds (e.g. `https://clubora-api.onrender.com`)
  - `BACKEND_URL` — Deployed backend origin checked against `/api/health` after backend deploy trigger

### Rollback & Backups
- **Backend (Render)**: In the Render dashboard -> Service -> **Events / Deploys**, select the previous healthy deploy and click **Rollback to this deploy**.
- **Frontend (Vercel)**: In Vercel -> **Deployments**, click **Promote to Production** on the previous verified deployment (or run `vercel rollback`).
- **Database (MongoDB Atlas)**: Enable continuous backups/snapshots before deploying breaking index or data changes; restore via Atlas Backup snapshots to a point prior to deploy.
