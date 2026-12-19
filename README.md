# CampusPulse — Full Stack Student Management System

A production-ready full-stack Student Management System built with **React.js (Vite)**, **Node.js**, **Express.js**, and **MySQL (`mysql2`)**.

---

## Architecture Overview

```text
full stack student management system/
├── api/
│   └── index.js                    # Vercel serverless entrypoint exporting Express app
├── database/
│   ├── schema.sql                  # MySQL database, students table, indexes & constraints
│   ├── schema.postgres.sql         # PostgreSQL (Neon) schema for Vercel deployment
│   └── seed.sql                    # Sample student records for local/demo testing
├── package.json                    # Root dependencies for Vercel serverless function
├── vercel.json                     # Vercel build config & /api + SPA rewrites
├── .vercelignore                   # Excludes local .env files and build artifacts on deploy
├── backend/
│   ├── .env.example                # Backend environment variable template
│   ├── package.json
│   ├── scripts/
│   │   └── seedNeon.js             # Creates & seeds the students table in Neon Postgres
│   ├── src/
│   │   ├── app.js                  # Express app, CORS config, routes & error middleware
│   │   ├── server.js               # Server entry point & graceful shutdown
│   │   ├── config/
│   │   │   └── db.js               # mysql2 connection pool (supports DB_* or MYSQL_URL + SSL)
│   │   ├── controllers/
│   │   │   └── studentController.js# Parameterized SQL CRUD, search, filter, stats
│   │   ├── middleware/
│   │   │   ├── errorHandler.js     # Centralized HTTP error & MySQL constraint handling
│   │   │   └── notFound.js         # 404 handler for unknown routes
│   │   ├── routes/
│   │   │   └── studentRoutes.js    # /api/students REST route definitions
│   │   └── utils/
│   │       ├── ApiError.js         # Custom operational HTTP error class
│   │       └── validateStudent.js  # Request payload & ID validation
│   └── tests/
│       └── students.test.js        # Backend unit & API route tests (node:test)
└── frontend/
    ├── .env.example                # Frontend environment variable template (VITE_API_URL)
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx                 # Dashboard state, debounced search, CRUD flows
        ├── index.css               # Responsive dashboard styling
        ├── main.jsx
        ├── api/
        │   └── studentsApi.js      # Fetch client using VITE_API_URL
        ├── utils/
        │   └── validation.js       # Client-side form validation
        └── components/
            ├── StatsCards.jsx      # Summary statistics cards
            ├── FilterBar.jsx       # Search + Department/Status filters + Reset
            ├── StudentTable.jsx    # Responsive student roster table
            ├── StudentModal.jsx    # Add/Edit modal form with field validation
            └── DeleteConfirmModal.jsx # Delete confirmation dialog
```

### Key Technical Highlights
- **SQL Injection Prevention**: All queries use `mysql2/promise` connection pooling with prepared `?` placeholders (`pool.execute`).
- **Consistent Validation & Conflict Handling**: Both client and server validate fields (`student_code`, `email`, `phone`, `year_of_study`, `enrollment_date`, `status`). Duplicate `student_code` or `email` constraints return HTTP `409 Conflict` with field-level error feedback.
- **CORS & Deployment Readiness**: Backend CORS supports comma-separated origins via `CORS_ORIGIN` (or `FRONTEND_URL`), and database config supports both discrete `DB_*` variables and `MYSQL_URL` with optional TLS (`DB_SSL=true`).

---

## Local Setup & Testing

### Prerequisites
- **Node.js** `>= 18`
- **MySQL** `8.0+`

### 1. Set Up the MySQL Database
Run the schema and seed scripts against your local MySQL server:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Configure & Run the Backend
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` with your local MySQL credentials (`DB_USER`, `DB_PASSWORD`, `DB_NAME=student_management`), then install and start:

```bash
npm install
npm run dev
```

Verify the backend health endpoint:
```bash
curl http://localhost:5000/api/health
```

Run backend tests:
```bash
npm test
```

### 3. Configure & Run the Frontend
Open a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## REST API Documentation

Base URL (local): `http://localhost:5000`

### Health Check
- **`GET /api/health`**
  - `200 OK`: `{ "success": true, "status": "healthy", "database": "connected", "timestamp": "..." }`
  - `503 Service Unavailable`: Database unreachable.

### List Students (Search & Filter)
- **`GET /api/students`**
  - Query parameters (all optional):
    - `search` — matches `full_name`, `email`, `student_code`, or `course`
    - `department` — exact department match (e.g., `Computer Science`)
    - `status` — `Active`, `Graduated`, or `Inactive`
  - `200 OK`:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": 1,
          "student_code": "STU-2026-001",
          "full_name": "Aarav Sharma",
          "email": "aarav.sharma@university.edu",
          "phone": "+1-555-0101",
          "course": "B.Tech Computer Science",
          "department": "Computer Science",
          "year_of_study": 3,
          "enrollment_date": "2024-08-19",
          "status": "Active",
          "created_at": "2026-12-19T07:00:00.000Z"
        }
      ],
      "meta": {
        "count": 1,
        "stats": {
          "totalStudents": 8,
          "activeStudents": 5,
          "graduatedStudents": 2,
          "inactiveStudents": 1,
          "departmentsCount": 5
        },
        "departments": [
          "Business Administration",
          "Computer Science",
          "Design & Media",
          "Electrical Engineering",
          "Mathematics",
          "Mechanical Engineering"
        ]
      }
    }
    ```
  - `400 Bad Request`: Invalid `status` query parameter.

### Get Single Student
- **`GET /api/students/:id`**
  - `200 OK`: `{ "success": true, "data": { ... } }`
  - `400 Bad Request`: Non-numeric or non-positive `:id`.
  - `404 Not Found`: No student with that ID.

### Create Student
- **`POST /api/students`**
  - Request Body (`application/json`):
    ```json
    {
      "student_code": "STU-2026-009",
      "full_name": "Clara Nguyen",
      "email": "clara.nguyen@university.edu",
      "phone": "+1-555-0109",
      "course": "B.S. Computer Science",
      "department": "Computer Science",
      "year_of_study": 1,
      "enrollment_date": "2026-08-20",
      "status": "Active"
    }
    ```
  - `201 Created`: `{ "success": true, "message": "Student created successfully.", "data": { ... } }`
  - `400 Bad Request`: Missing or invalid input fields (`errors` map included).
  - `409 Conflict`: Duplicate `student_code` or `email`.

### Update Student
- **`PUT /api/students/:id`**
  - Request Body: Same schema as `POST /api/students`.
  - `200 OK`: `{ "success": true, "message": "Student updated successfully.", "data": { ... } }`
  - `400 Bad Request`: Invalid ID or field validation errors.
  - `404 Not Found`: Student does not exist.
  - `409 Conflict`: `student_code` or `email` conflicts with another student.

### Delete Student
- **`DELETE /api/students/:id`**
  - `200 OK`: `{ "success": true, "message": "Student deleted successfully.", "data": { "id": 9 } }`
  - `400 Bad Request`: Invalid ID.
  - `404 Not Found`: Student does not exist.

---

## Live Deployment Guide

### Option 1: Full-Stack on Vercel + Neon PostgreSQL (Recommended)
This repository is configured to deploy both the React frontend and Express API together on Vercel using `vercel.json` and `api/index.js`.

1. **Import or link from the repository root** (do **not** set Root Directory to `frontend/`):
   - `vercel.json` runs `cd frontend && npm install && npm run build`, publishes `frontend/dist`, and routes `/api/*` to `api/index.js`.
   - Keep `VITE_API_URL` **unset** in Vercel so the frontend calls relative `/api/...` routes on the same origin.
2. **Connect a Neon PostgreSQL database** in Vercel Storage (sets `DATABASE_URL` / `POSTGRES_URL` automatically).
   - `backend/src/config/db.js` detects `DATABASE_URL` / `POSTGRES_URL` automatically and switches from MySQL to `@neondatabase/serverless`.
3. **Initialize & seed the Neon database**:
   - Run `database/schema.postgres.sql` against your Neon database, or run:
     ```bash
     node backend/scripts/seedNeon.js
     ```
     (reads `DATABASE_URL` from the environment or `frontend/.env.local`).
4. **Verify deployment**:
   - Open `https://<your-project>.vercel.app/api/health` and confirm `"database": "connected"` and `"dialect": "postgres"`.

### Option 2: Separate Frontend & Backend (MySQL)

### Step 1: Provision Managed MySQL (Railway or Aiven)
1. **Option A — Aiven for MySQL (Free Tier)**:
   - Create a MySQL service in Aiven.
   - Note the host, port, username (`avnadmin`), password, and default database (`defaultdb`).
   - Connect using MySQL CLI or a client (e.g., TablePlus / MySQL Workbench) and run the `CREATE TABLE students (...)` statement from `database/schema.sql` (and `INSERT INTO students ...` from `database/seed.sql`) inside `defaultdb` (skip the `CREATE DATABASE` / `USE student_management` lines if your provider restricts creating new schemas).
   - Enable `DB_SSL=true` in your backend environment variables.
2. **Option B — Railway MySQL**:
   - Create a new Railway project and add a **MySQL** service.
   - Copy the `MYSQL_URL` connection string from the service Variables tab.
   - Connect to the `railway` database and execute the `CREATE TABLE` and `INSERT` statements from `database/schema.sql` and `database/seed.sql`.

### Step 2: Deploy the Backend (Render or Railway)
1. Push this repository to GitHub.
2. Create a new **Web Service** on **Render** (or **Service** on **Railway**):
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
3. Configure Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000` (Render/Railway automatically inject `PORT`; keeping a fallback is fine)
   - `CORS_ORIGIN=https://your-frontend-domain.vercel.app` (update after deploying the frontend)
   - Either `MYSQL_URL=<your-hosted-mysql-url>` **or** `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `DB_SSL=true` (required for Aiven; set `DB_SSL_REJECT_UNAUTHORIZED=false` only if needed for self-signed certs without a CA bundle)
4. Verify your deployed API at `https://your-backend-url/api/health`.

### Step 3: Deploy the Frontend (Vercel or Netlify)
1. **Vercel**:
   - Import the GitHub repository in Vercel.
   - Set **Root Directory** to `frontend`.
   - Framework Preset: **Vite** (`npm run build`, output directory `dist`).
   - Add Environment Variable:
     - `VITE_API_URL=https://your-backend-url` (no trailing slash).
   - Deploy.
2. **Netlify**:
   - Create a new site from Git.
   - Set **Base directory** to `frontend`, **Build command** to `npm run build`, and **Publish directory** to `frontend/dist`.
   - Add Environment Variable `VITE_API_URL=https://your-backend-url`.
   - Deploy.

### Step 4: Finalize CORS
Once your frontend has its live URL (e.g., `https://campuspulse.vercel.app`), update `CORS_ORIGIN` on Render/Railway to match that exact origin (without a trailing slash) and redeploy/restart the backend service.
