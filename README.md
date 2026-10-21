# ResumeZ AI — Career Acceleration & Technical Interview Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-ef233c.svg)](LICENSE)
[![Python: 3.11+](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](https://www.python.org/)
[![FastAPI: 0.143+](https://img.shields.io/badge/FastAPI-0.143%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![React: 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Vite: 8.3+](https://img.shields.io/badge/Vite-8.3%2B-646cff.svg)](https://vitejs.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-336791.svg)](https://supabase.com/)
[![Render](https://img.shields.io/badge/Render-Backend_Ready-46E3B7.svg)](https://render.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Frontend_Ready-black.svg)](https://vercel.com/)

ResumeZ AI is an executive, end-to-end career platform combining **real-time resume authoring**, **heuristic ATS compatibility scoring**, **Google Gemini AI writing tools**, **GitHub portfolio engineering analysis**, and an **interactive, question-first technical interview practice platform** for Aptitude, Logical Reasoning, and Data Structures & Algorithms.

Every feature is backed by real server endpoints, authentic in-memory file parsing, and persistent database storage—free from static placeholders or simulated responses.

---

## Table of Contents

- [Overview & Value Proposition](#overview--value-proposition)
- [Implemented Features & Capabilities](#implemented-features--capabilities)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Windows PowerShell Local Setup Guide](#windows-powershell-local-setup-guide)
  - [Prerequisites](#prerequisites)
  - [1. Clone Repository](#1-clone-repository)
  - [2. Backend Setup (PowerShell)](#2-backend-setup-powershell)
  - [3. Frontend Setup (PowerShell)](#3-frontend-setup-powershell)
- [Environment Configuration (.env)](#environment-configuration-env)
- [Supabase PostgreSQL Database Configuration](#supabase-postgresql-database-configuration)
- [Verified API Endpoints & Routes](#verified-api-endpoints--routes)
- [Automated Testing & Production Build](#automated-testing--production-build)
- [Production Deployment Guide](#production-deployment-guide)
  - [Deploying Backend to Render](#deploying-backend-to-render)
  - [Deploying Frontend to Vercel](#deploying-frontend-to-vercel)
  - [CORS & Production Environment Linking](#cors--production-environment-linking)
- [Security Practices](#security-practices)
- [Troubleshooting Common Issues](#troubleshooting-common-issues)
- [Contributing](#contributing)
- [License](#license)

---

## Overview & Value Proposition

Job seekers often struggle with misaligned resumes, unparsed applicant tracking systems (ATS), weak portfolio presentations, and unstructured interview preparation. ResumeZ AI solves these challenges with six integrated modules:

1. **Structured Executive Resume Builder:** Real-time editing across three templates (Classic, Modern, Minimalist) with live preview, cloud autosave, and client-side vector A4 print & PDF export.
2. **Deterministic ATS Scanner:** In-memory upload parser for PDF and DOCX documents with transparent 5-factor scoring (Contact, Structure, Impact, Readability, and Relevance) and exact missing keyword identification.
3. **Fact-Grounded Gemini AI Suite:** Bullet point rewriter, metric quantification assistant, and grammar enhancer using Google Gemini models, backed by server-side rate limits and Pydantic schemas.
4. **GitHub Portfolio Analyzer:** Ingests public GitHub profiles and repositories to evaluate documentation completeness, commit recency, and language diversity, generating role-tailored engineering gap recommendations.
5. **Interactive Interview Practice Platform:** Question-focused practice for **Quantitative Aptitude**, **Logical Reasoning**, and **DSA** problems with instant evaluation, mathematical step-by-step solutions, external LeetCode practice links, and persistent progress metrics.
6. **Career Utilities Hub:** Fast calculators for percentage impact, salary conversions, recruiter email extraction, and engineering career roadmaps.

---

## Implemented Features & Capabilities

| Module | Feature | Implementation Details |
| :--- | :--- | :--- |
| **Authentication** | JWT User Auth & Sessions | Secure password hashing (`argon2id` / `pwdlib`), Bearer JWT access tokens, persistent local storage, and automatic session restoration. |
| **Resume Builder** | Multi-Section Resume Editor | Live preview, real-time sync, 3 professional templates (Classic, Modern, Minimalist). |
| **Resume Builder** | High-Res A4 PDF Export | Dedicated CSS `@media print` rules; clean vector output using browser print engine (`window.print()`). |
| **Resume Builder** | Database Persistence & CRUD | Create, update, duplicate, and delete resumes in Supabase PostgreSQL; strict user isolation. |
| **Resume Builder** | Public Shareable Resumes | Custom slugs (`/r/:slug`), public view counters, and independent public view page. |
| **ATS Analyzer** | Document Text Extraction | In-memory stream parser (`pypdf` & `python-docx`) supporting `.pdf` and `.docx` up to 5 MB. |
| **ATS Analyzer** | Transparent 5-Factor Scoring | Contact info (15%), Section structure (20%), Quantifiable impact (25%), Readability (20%), and Job keyword match (20%). |
| **ATS Analyzer** | Keyword Matching Engine | Identifies exact matched and missing job keywords with section evidence. |
| **AI Writing Tools** | Bullet Point Rewriter | Action-verb enhancement and executive framing using Google Gemini. |
| **AI Writing Tools** | Metric Quantifier | Formulates measurable achievements from candidate-supplied outcomes. |
| **AI Writing Tools** | Grammar & Tone Enhancer | Grammar, flow, and conciseness checker. |
| **GitHub Analyzer** | Profile & Repo Ingestion | GitHub REST API v3 integration with in-memory caching and rate limit monitoring. |
| **GitHub Analyzer** | Heuristic Portfolio Scoring | Evaluates README presence, open-source licenses, descriptions, language diversity, and commit recency. |
| **GitHub Analyzer** | Role Project Recommendations | Project suggestions for Full Stack, Backend, Frontend, DevOps, or Data Engineering. |
| **Interview Practice** | Quantitative Aptitude Bank | 10 topics: Percentages, Profit & Loss, Ratio & Proportion, Time & Work, Time/Speed/Distance, Averages, Probability, Permutations, Number Systems, and Interest. |
| **Interview Practice** | Logical Reasoning Bank | 10 topics: Series, Analogies, Coding & Decoding, Blood Relations, Direction Sense, Syllogisms, Seating, Puzzles, Statement & Conclusion, and Deductions. |
| **Interview Practice** | DSA Problem Library | 15 topics: Arrays, Strings, Hashing, Two Pointers, Sliding Window, Binary Search, Linked Lists, Stacks/Queues, Trees, Graphs, Heaps, Backtracking, Greedy, DP, and Recursion. |
| **Interview Practice** | Practice & Problem Workspace | MCQ evaluation with instant feedback and step-by-step logic; DSA statements with I/O examples, constraints, company tags, and LeetCode practice links. |
| **Interview Practice** | Real User Progress Tracking | Derives attempted count, solved count, objective accuracy %, and revision bookmarks directly from stored user records. |
| **Interview Practice** | AI Mock Technical Practice | Gemini-evaluated mock answers with structured rubric feedback and resume-based interview question generation. |
| **Utilities Hub** | Quick Career Calculators | Percentage change & impact calculator, multi-currency salary converter, recruiter email text extractor, and engineering career roadmap sprint planner. |
| **Admin Portal** | Private Operations Dashboard | Isolated token storage, brute-force rate limiter, system diagnostics, and user telemetry (`/admin`). |

---

## System Architecture

```mermaid
graph TD
    subgraph Client["Frontend Client (React 19 + Vite)"]
        UI["React SPA & React Router v7"]
        Theme["Red-Noir Design System"]
        API_Client["Centralized Fetch Clients (api.js, adminApi.js)"]
        Print["A4 Print Engine (@media print)"]
        UI --> Theme
        UI --> API_Client
        UI --> Print
    end

    subgraph Hosting["Production Cloud Hosting"]
        Vercel["Vercel (Frontend CDN & Edge)"]
        Render["Render (FastAPI Python Web Service)"]
        Supabase["Supabase (Managed PostgreSQL)"]
        Gemini["Google Gemini AI API"]
        GitHub["GitHub REST API v3"]
        Vercel -->|HTTPS / API Requests| Render
        Render -->|SQLAlchemy / psycopg| Supabase
        Render -->|google-genai SDK| Gemini
        Render -->|httpx / REST| GitHub
    end

    API_Client -.->|VITE_API_BASE_URL| Render
```

---

## Technology Stack

### Frontend
- **Library & Framework:** React 19, Vite 8.3
- **Routing:** React Router v7 (declarative client-side routing with SPA rewrite support)
- **Styling:** Custom Red-Noir Design System (pure vanilla CSS tokens, glassmorphism surfaces, responsive grid, zero bulky CSS frameworks)
- **Icons:** Lucide React
- **Document Export:** Native high-resolution vector `@media print` CSS engine

### Backend
- **Framework:** FastAPI 0.143, Starlette 1.7
- **ASGI Server:** Uvicorn 0.54
- **Validation & Schemas:** Pydantic v2 & Pydantic-Settings
- **ORM & Database:** SQLAlchemy 2.1 with `psycopg 3` & `pg8000` drivers
- **Security & Authentication:** PyJWT 2.15, Argon2-cffi 25.1, Pwdlib 0.3
- **Document Parsers:** PyPDF 6.21, Python-Docx 1.2 (100% in-memory)
- **HTTP Client:** HTTPX 0.28
- **AI SDK:** `google-genai` 2.31 (Gemini 2.5/3.5 models)

### Database & Infrastructure
- **Database:** Supabase PostgreSQL (supports connection pooling on port 6543 and direct connection on port 5432)
- **Frontend Hosting:** Vercel
- **Backend Hosting:** Render

---

## Repository Structure

```
ResumeZ-AI/
├── backend/
│   ├── app/
│   │   ├── api/                  # FastAPI route controllers
│   │   │   ├── admin.py          # Private admin portal endpoints
│   │   │   ├── deps.py           # Dependency injection (Auth, DB session)
│   │   │   └── routes.py         # Main application API routes
│   │   ├── core/                 # Core server infrastructure
│   │   │   ├── config.py         # Pydantic BaseSettings configuration
│   │   │   ├── database.py       # Engine creation, URL normalization, pooling
│   │   │   ├── init_db.py        # Database initialization & migration runner
│   │   │   └── security.py       # Password hashing, JWT signing, rate limiters
│   │   ├── models/               # SQLAlchemy Declarative Models
│   │   │   ├── interview_prep.py # InterviewProgress model (JSON progress)
│   │   │   ├── resume.py         # Resume model (user_id, JSON data, public slugs)
│   │   │   └── user.py           # User authentication model
│   │   ├── schemas/              # Pydantic request & response schemas
│   │   │   ├── admin.py, ai.py, analysis.py, github.py, interview_prep.py, etc.
│   │   └── services/             # Core business logic
│   │       ├── ats_analyzer.py   # Deterministic 5-factor scoring engine
│   │       ├── document_parser.py# In-memory PDF & DOCX stream text extraction
│   │       ├── gemini_service.py # Google Gemini API integration
│   │       ├── github_service.py # GitHub REST API v3 portfolio scanner
│   │       ├── interview_prep_service.py # Interview questions & progress logic
│   │       └── practice_dataset.py       # Curated Aptitude, Reasoning, DSA data
│   ├── migrations/               # Non-destructive schema column additions
│   ├── migrate.py                # Standalone database migration runner
│   ├── requirements.txt          # Python dependencies
│   ├── pytest.ini                # Pytest configuration
│   └── .env.example              # Backend environment template
├── frontend/
│   ├── public/                   # Favicon, SVG icons, _redirects
│   ├── src/
│   │   ├── admin/                # Admin login & dashboard views and API
│   │   ├── components/           # Navbar, Footer, Resume Editor, Preview
│   │   ├── data/                 # Client question catalog & topic definitions
│   │   ├── pages/                # Route pages (Editor, ATS, AI, Interview, etc.)
│   │   ├── services/             # api.js and unit tests
│   │   ├── App.jsx, App.css      # Root application layout & Red-Noir styling
│   │   └── main.jsx              # Entry point
│   ├── package.json              # NPM dependencies and scripts
│   ├── vercel.json               # Vercel SPA rewrite rule
│   └── .env.example              # Frontend environment template
├── render.yaml                   # Render Blueprint deployment definition
├── vercel.json                   # Root-level Vercel configuration
├── DEPLOYMENT.md                 # Production deployment walkthrough
└── README.md                     # Project documentation
```

---

## Windows PowerShell Local Setup Guide

### Prerequisites
* **Python:** 3.11+ (verified compatible up to 3.14)
* **Node.js:** 18+ or 20+
* **Git** installed on your system

### 1. Clone Repository
```powershell
git clone https://github.com/thenikhilbisht/ResumeZ.git
cd ResumeZ
```

### 2. Backend Setup (PowerShell)
```powershell
# Navigate to backend directory
cd backend

# Create a virtual environment
python -m venv .venv

# Activate the virtual environment
.venv\Scripts\Activate.ps1

# Upgrade pip and install dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt

# Create your local .env from the example
Copy-Item .env.example .env

# Run database migrations / schema verification
python migrate.py

# Launch the FastAPI dev server
uvicorn app.main:app --reload --port 8000
```
Backend will be live at `http://localhost:8000`. Test the health probe at `http://localhost:8000/health`.

### 3. Frontend Setup (PowerShell)
Open a separate PowerShell terminal window:
```powershell
# Navigate to frontend directory
cd frontend

# Install Node dependencies
npm install

# Create local .env from the example
Copy-Item .env.example .env

# Launch the Vite dev server
npm run dev
```
Frontend will be live at `http://localhost:5173`.

---

## Environment Configuration (.env)

### Backend (`backend/.env`)
```ini
APP_NAME=ResumeZ AI API
APP_VERSION=1.0.0
# Set to 'development' locally; set to 'production' on Render
ENVIRONMENT=development
API_V1_PREFIX=/api/v1

# CORS: Comma-separated allowed frontend origins (no trailing slashes)
FRONTEND_ORIGIN=http://localhost:5173,http://localhost:3000
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# SUPABASE POSTGRESQL (or SQLite for local offline testing: sqlite:///./resumez.db)
DATABASE_URL=postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require

# AUTHENTICATION (Must be >= 32 characters in production)
JWT_SECRET_KEY=generate_a_random_64_character_hex_string_using_python_secrets

# GOOGLE GEMINI AI
GEMINI_API_KEY=your_google_gemini_api_key_from_ai_studio
GEMINI_MODEL=gemini-3.8-flash

# OPTIONAL GITHUB ANALYZER TOKEN
GITHUB_TOKEN=

# PRIVATE ADMINISTRATOR PORTAL
ADMIN_EMAIL=admin@resumez.ai
ADMIN_PASSWORD=your_secure_admin_password
ADMIN_SESSION_EXPIRE_MINUTES=60
ADMIN_RATE_LIMIT_MAX_ATTEMPTS=5
ADMIN_RATE_LIMIT_WINDOW_MINUTES=15
```

### Frontend (`frontend/.env`)
```ini
# Production Render URL (or http://localhost:8000 locally)
VITE_API_BASE_URL=http://localhost:8000
VITE_API_URL=http://localhost:8000
```

---

## Supabase PostgreSQL Database Configuration

ResumeZ AI uses SQLAlchemy with automatic driver and protocol normalization:
* **Legacy Protocol Conversion:** URLs starting with `postgres://` are automatically normalized to `postgresql+psycopg://`.
* **Driver Optimization:**
  * For `psycopg` (v3): Uses `connect_timeout=15` and `sslmode=require`.
  * For `pg8000`: Uses `timeout=15`.
  * For `sqlite`: Uses `timeout=15` and `check_same_thread=False`.
* **Connection Pooling:** In production, pools connections (`pool_size=5`, `max_overflow=10`, `pool_recycle=300`, `pool_pre_ping=True`).
* **Connection Mode Recommendations:**
  * **Port 6543 (Connection Pooler):** Best for serverless environments (Supavisor / PgBouncer).
  * **Port 5432 (Direct Connection):** Standard direct session connection.
* **Running Migrations:**
  ```powershell
  python backend/migrate.py
  ```
  `migrate.py` is safe, non-destructive, and idempotent. It creates any missing tables and verifies all required columns without modifying existing user data.

---

## Verified API Endpoints & Routes

All routes are prefixed with `/api/v1` (with root health probes available at `/` and `/health`):

### System & Health Probes
* `GET /`: API root welcome banner and status.
* `GET /health`: Lightweight health check probe for Render infrastructure checks.
* `GET /api/v1/health`: Detailed backend health check.
* `GET /api/v1/info`: Application version, runtime, and enabled feature list.
* `GET /api/v1/db-check`: Live database connectivity verification.

### Authentication & User Accounts
* `POST /api/v1/auth/register`: Create a new user account with hashed password.
* `POST /api/v1/auth/login`: Authenticate email/password and obtain a signed JWT token.
* `GET /api/v1/auth/me`: Retrieve authenticated user profile (requires Bearer token).

### Resume Management (CRUD)
* `GET /api/v1/resumes`: List all resumes owned by the authenticated user.
* `POST /api/v1/resumes`: Create a new resume.
* `GET /api/v1/resumes/{id}`: Fetch single resume by ID (enforces user ownership).
* `PUT /api/v1/resumes/{id}`: Update resume contents and title.
* `DELETE /api/v1/resumes/{id}`: Delete resume.
* `POST /api/v1/resumes/{id}/duplicate`: Clone an existing resume.
* `PUT /api/v1/resumes/{id}/publish`: Toggle public shareable status and assign a slug.
* `GET /api/v1/public/resumes/{slug}`: Public endpoint to fetch published resume by slug.

### ATS Compatibility & Resume Scanning
* `POST /api/v1/analysis/scan-and-analyze`: Upload PDF/DOCX file with optional job description. Returns parsed text, 5-factor category scores, matched keywords, and missing keywords.
* `POST /api/v1/analysis/score`: Score pre-parsed resume text against a target job description.

### Gemini AI Writing Assistant
* `GET /api/v1/ai/status`: Inspect Gemini service configuration and model status.
* `POST /api/v1/ai/rewrite`: Rewrite bullet points for action verbs, executive tone, and conciseness.
* `POST /api/v1/ai/quantify-bullet`: Suggest metrics and quantifiable impact from bullet points.
* `POST /api/v1/ai/grammar-check`: Review and correct spelling, grammar, and sentence structure.

### GitHub Portfolio Analyzer
* `POST /api/v1/github/analyze`: Ingest public GitHub username, parse repositories, and return heuristic portfolio health score and role-targeted project recommendations.
* `GET /api/v1/github/rate-limit-status`: Inspect GitHub API rate limit usage.

### Interview Practice Platform
* `GET /api/v1/interview-prep/questions`: Fetch full categorized question bank (Aptitude, Reasoning, DSA).
* `GET /api/v1/interview-prep/curriculum`: Legacy curriculum and topic breakdown.
* `GET /api/v1/interview-prep/progress`: Fetch user's practice progress, solved counts, objective accuracy, and notes.
* `PUT /api/v1/interview-prep/progress/problem/{problem_id}`: Update practice status, MCQ answer selection, correctness, and personal notes.
* `POST /api/v1/interview-prep/feedback`: AI mock technical interview answer evaluation.
* `POST /api/v1/interview-prep/resume-questions`: Generate interview questions tailored to a specific uploaded resume.

### Career Utilities
* `POST /api/v1/utilities/percentage-calc`: Math calculation for impact metrics and salary changes.
* `POST /api/v1/utilities/salary-convert`: Currency conversions, annual/hourly conversions, and tax estimates.
* `POST /api/v1/utilities/extract-emails`: Extract and validate email addresses from recruiter messages.
* `POST /api/v1/career/roadmap`: Generate engineering milestone timelines.

### Private Administrator Portal (`/api/v1/admin`)
* `POST /api/v1/admin/auth/login`: Admin authentication protected by client-IP rate limiting.
* `GET /api/v1/admin/stats/overview`: Overview analytics, total resumes, registered users, and system uptime.
* `GET /api/v1/admin/users`: Paginated list of registered users.
* `GET /api/v1/admin/system/status`: Infrastructure diagnostics, memory usage, and database connection state.

---

## Automated Testing & Production Build

### Running Backend Tests (pytest)
```powershell
cd backend
.venv\Scripts\activate
pytest
```
* **Result:** **108 passed** (100% passing across all 10 test modules).

### Running Frontend Tests (Node test runner)
```powershell
cd frontend
npm test -- --run
```
* **Result:** **35 passed, 0 failed** (covers API client token storage, headers, error handling, and admin API).

### Running Frontend Lint (ESLint)
```powershell
cd frontend
npm run lint
```
* **Result:** **0 errors, 0 warnings** across 1970 modules.

### Validating Frontend Production Build (Vite)
```powershell
cd frontend
npm run build
```
* **Result:** Built in **~320ms** producing optimized output in `frontend/dist/`.

---

## Production Deployment Guide

ResumeZ AI is configured for deployment with **Render** (FastAPI backend) and **Vercel** (React frontend). Full instructions are available in [DEPLOYMENT.md](DEPLOYMENT.md).

### Deploying Backend to Render
1. Log in to [dashboard.render.com](https://dashboard.render.com/) and click **New +** -> **Web Service**.
2. Connect your GitHub repository (`thenikhilbisht/ResumeZ`).
3. Set the following settings:
   - **Root Directory:** `backend` *(CRITICAL)*
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
4. Add the required environment variables:
   - `ENVIRONMENT` = `production`
   - `DATABASE_URL` = your Supabase connection string ending with `?sslmode=require`
   - `JWT_SECRET_KEY` = minimum 32-character random hex string
   - `GEMINI_API_KEY` = your Google AI Studio API key
   - `FRONTEND_ORIGIN` = `https://<your-app>.vercel.app`
5. Click **Create Web Service**. Copy your live Render URL (e.g. `https://resumez-backend.onrender.com`).

### Deploying Frontend to Vercel
1. Log in to [vercel.com](https://vercel.com/) and click **Add New...** -> **Project**.
2. Select your repository.
3. In project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` *(CRITICAL)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add environment variables:
   - `VITE_API_BASE_URL` = `https://<your-render-slug>.onrender.com`
   - `VITE_API_URL` = `https://<your-render-slug>.onrender.com`
5. Click **Deploy**. Vercel will build and assign your domain (e.g. `https://resumez-ai.vercel.app`).

### CORS & Production Environment Linking
1. Return to **Render Dashboard** -> your service -> **Environment**.
2. Update `FRONTEND_ORIGIN` to your exact Vercel production domain:
   ```
   FRONTEND_ORIGIN=https://resumez-ai.vercel.app
   CORS_ORIGINS=https://resumez-ai.vercel.app
   ```
3. Save changes. Render will apply the new origin automatically.
*(Note: Preview branch deployments like `https://*.vercel.app` are handled automatically by backend regex).*

---

## Security Practices

* **No Secrets in Source Control:** `.env`, virtual environments, and build artifacts are strictly excluded by `.gitignore`.
* **Strict Production Configuration:** When `ENVIRONMENT=production`, the application refuses to boot if `JWT_SECRET_KEY` is missing or shorter than 32 characters, or if `DATABASE_URL` is empty.
* **Error Sanitization:** In production, unhandled server errors return sanitized messages to prevent database schema, table names, or tracebacks from being exposed to clients.
* **Client Isolation:** Frontend builds only expose `VITE_API_BASE_URL`. Database credentials, JWT secrets, and AI keys remain server-side on Render.
* **Admin Rate Limiting:** Brute-force protection limits failed admin login attempts with IP-based cooldowns.
* **In-Memory File Processing:** Uploaded resumes for ATS scoring are parsed in memory using `io.BytesIO` and never persisted to local disk.

---

## Troubleshooting Common Issues

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| **Direct URL refresh returns 404 on Vercel** | SPA routing rewrite missing | Verified included in `frontend/vercel.json` and root `vercel.json` (`[{"source": "/(.*)", "destination": "/index.html"}]`). |
| **Render 502 / Application Failed to Start** | Missing `$PORT` binding | Ensure Start Command is `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. |
| **Supabase Connection Error** | Missing SSL or wrong dialect | Ensure `DATABASE_URL` ends with `?sslmode=require`. The backend automatically normalizes `postgres://` to `postgresql+psycopg://`. |
| **CORS blocked in browser console** | `FRONTEND_ORIGIN` mismatch | Check Render environment variables to ensure `FRONTEND_ORIGIN` matches your exact Vercel URL without trailing slashes. |
| **Render Free Tier Cold Starts** | Free instance spins down after 15 min of inactivity | Initial request after inactivity may take 30–50 seconds. Upgrade to Render Starter ($7/mo) for persistent uptime. |

---

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature-name`.
3. Commit your changes with descriptive messages: `git commit -m "Add feature description"`.
4. Ensure all tests pass:
   - Backend: `pytest` in `backend/`
   - Frontend: `npm test -- --run` and `npm run lint` in `frontend/`
5. Push to your branch: `git push origin feature/your-feature-name`.
6. Open a Pull Request.

---

## License

This project is open source and available under the [MIT License](LICENSE).
Copyright (c) 2026 Nikhil Bisht.
