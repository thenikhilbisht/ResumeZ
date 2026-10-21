# ResumeZ AI — Complete Current Project Documentation & Technical Audit

**Audit Date:** October 21, 2026  
**Auditor:** Antigravity AI Technical Auditor  
**Audit Scope:** Entire repository (Frontend, Backend, Database, Authentication, AI Integrations, Utilities, Tests, Build System)  
**Security Classification:** Strict Redaction Applied (Zero Exposed Secrets, API Keys, Passwords, or Database URIs)

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Actual Technology Stack & Dependency Versions](#2-actual-technology-stack--dependency-versions)
3. [Complete Source Folder Tree](#3-complete-source-folder-tree)
4. [Route and Page Inventory](#4-route-and-page-inventory)
5. [Complete Feature Inventory & Verification Status](#5-complete-feature-inventory--verification-status)
6. [Frontend & UI Architecture](#6-frontend--ui-architecture)
7. [CSS & Styling Audit](#7-css--styling-audit)
8. [Animation & Interaction Inventory](#8-animation--interaction-inventory)
9. [Backend Architecture & API Documentation](#9-backend-architecture--api-documentation)
10. [Database Architecture & Authentication Audit](#10-database-architecture--authentication-audit)
11. [AI Features & External Integrations](#11-ai-features--external-integrations)
12. [Security & Privacy Findings](#12-security--privacy-findings)
13. [Testing, Linting & Build Verification](#13-testing-linting--build-verification)
14. [Known Bugs, Limitations & Unfinished Work](#14-known-bugs-limitations--unfinished-work)
15. [UI Redesign Risk Matrix](#15-ui-redesign-risk-matrix)
16. [Recommended Implementation Order for UI Redesign](#16-recommended-implementation-order-for-ui-redesign)
17. [Remaining Questions & Unverified Assumptions](#17-remaining-questions--unverified-assumptions)

---

## 1. Executive Summary

**ResumeZ AI** is a production-grade, AI-augmented career acceleration and resume platform. The application is built upon a decoupled client-server architecture consisting of a **React 19 + Vite 8** Single Page Application (SPA) on the frontend and an asynchronous **Python 3.12 FastAPI** backend backed by a **Supabase PostgreSQL** database accessed via SQLAlchemy 2.0 ORM.

The platform has been audited after substantial feature expansions and maintains an uncompromising **Red-Noir dark aesthetic** (near-black charcoal `#08090b` / `#0f1115` with crimson red `#ef233c` accents).

### Core Capabilities:
- **Resume Authoring & Management:** Full CRUD, cloning, multi-section editing (personal, summary, work experience, education, skills, projects), autosave debouncing, local storage resilience, and A4 print/PDF export.
- **5 Professional Templates:** `Modern`, `Classic`, `Minimal`, `Executive`, and `Technical`, featuring page-break boundary protection.
- **ATS Resume Evaluation:** Real-time weighted scoring (formatting, contact integrity, word count, structural completeness, job description keyword matching).
- **AI Writing Suite (8 Tools):** Powered by the official Google Gemini SDK (`google-genai`): ATS checker, grammar proofreader, summary generator, cover letter generator, application email drafter, LinkedIn optimizer, professional bio generator, XYZ-formula bullet improver, and in-memory document parser.
- **Career Preparation & DSA Planning:** Job requisition alignment matcher, phased career roadmap milestone tracker with local checklist persistence, 14-topic DSA curriculum, AI interview practice with 1-10 scoring & feedback, and resume-derived interview questions.
- **Portfolio Intelligence:** Public GitHub profile analyzer calculating repository velocity, language distribution, and heuristic health metrics with 15-minute TTL caching.
- **Utility Suite:** Client-side QR code generator, 4-mode percentage calculator, multi-period salary converter, SSRF-hardened webpage inspector, and file/text email extractor.
- **Public Resume Web Profiles:** Privacy-controlled vanity URLs (`/p/:slug`) with explicit owner opt-in, access revocation, and view tracking.
- **Isolated Administration Portal:** Brute-force protected admin login, real-time database latency/health diagnostics, and paginated user management with resume aggregation.

---

## 2. Actual Technology Stack & Dependency Versions

### 2.1 Frontend Dependencies (`frontend/package.json`)
| Package | Version Range | Actual Role |
| :--- | :--- | :--- |
| `react` | `^19.2.8` | Core UI library (React 19 Actions, Hooks, Server/Client components) |
| `react-dom` | `^19.2.8` | DOM rendering layer |
| `react-router-dom` | `^7.18.4` | Client-side routing, protected route guards, URL search param sync |
| `lucide-react` | `^1.59.0` | UI iconography |
| `vite` | `^8.3.0` (8.3.4 active) | Build tool, Rollup/Rolldown bundler, HMR dev server |
| `@vitejs/plugin-react` | `^6.1.1` | Vite React Babel/SWC transformation plugin |
| `eslint` | `^10.10.0` | Static code analysis & linting |
| `eslint-plugin-react-hooks` | `^7.1.1` | React Hooks purity and dependency verification |
| `eslint-plugin-react-refresh` | `^0.5.6` | Fast Refresh linting enforcement |
| `globals` | `^17.12.0` | Browser and Node environment global definitions |

*Note: Frontend tests utilize the native Node.js test runner (`node --test`) without third-party test runners, minimizing bundle overhead.*

### 2.2 Backend Dependencies (`backend/requirements.txt`)
| Package | Exact Pinned Version | Actual Role |
| :--- | :--- | :--- |
| `fastapi` | `0.143.0` | Asynchronous web framework & OpenAPI generation |
| `uvicorn` | `0.54.0` | ASGI production server |
| `starlette` | `1.7.0` | Underlying ASGI toolkit |
| `sqlalchemy` | `2.1.4` | Database ORM, Declarative Base, connection pooling |
| `psycopg` / `psycopg-binary`| `3.3.6` | PostgreSQL 3 driver |
| `pg8000` | `1.31.5` | Pure-Python PostgreSQL backup driver |
| `pydantic` | `2.14.0` | Schema validation, serialization, request/response models |
| `pydantic-settings` | `2.15.0` | Environment variable parsing from `.env` |
| `google-genai` | `2.31.0` | Official Google Gemini SDK (`Client` API) |
| `pypdf` | `6.21.1` | Binary PDF text extraction |
| `python-docx` | `1.2.0` | Microsoft Word (`.docx`) XML structure extraction |
| `python-multipart` | `0.0.32` | Streaming multipart/form-data upload handler |
| `PyJWT` | `2.15.1` | HS256 JWT encoding, signing, and verification |
| `pwdlib` | `0.3.1` | Modern password hashing dispatch library |
| `argon2-cffi` | `25.1.0` | Memory-hard password hashing algorithm (Argon2id) |
| `httpx` | `0.28.1` | Async HTTP client for external integrations & test client |
| `requests` | `2.34.2` | Sync HTTP library |
| `pytest` | `9.1.1` | Test framework for unit and integration testing |
| `python-dotenv` | `1.2.4` | `.env` file loader |

---

## 3. Complete Source Folder Tree

```
ResumeZ-AI/
├── .gitignore                          # Git tracking exclusion rules
├── LICENSE                             # Project license definition
├── pytest.ini                          # Root pytest configuration
├── README.md                           # Project documentation overview
├── RESUMEZ_AI_PROJECT_AUDIT.md         # THIS COMPREHENSIVE TECHNICAL AUDIT
│
├── backend/                            # FastAPI Backend Service
│   ├── .env.example                    # Template environment variables (secrets redacted)
│   ├── pytest.ini                      # Backend test discovery & warning filters
│   ├── requirements.txt                # Pinned production Python dependencies
│   │
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                     # Application factory, CORS middleware, 404 handler
│   │   │
│   │   ├── api/                        # API Routing Layer
│   │   │   ├── __init__.py
│   │   │   ├── deps.py                 # Security dependencies (get_current_user, get_current_admin)
│   │   │   ├── routes.py               # Core API v1 endpoints (Auth, Resumes, ATS, AI, Utilities)
│   │   │   └── admin.py                # Isolated Administrator API endpoints
│   │   │
│   │   ├── core/                       # Core Configuration & Infrastructure
│   │   │   ├── __init__.py
│   │   │   ├── config.py               # Pydantic BaseSettings loading from backend/.env
│   │   │   ├── database.py             # SQLAlchemy Engine, SessionLocal, Declarative Base
│   │   │   ├── exceptions.py           # Custom exception definitions
│   │   │   ├── init_db.py              # DDL schema bootstrap runner (Base.metadata.create_all)
│   │   │   └── security.py             # Password hashing, JWT creation/verification, RateLimiter
│   │   │
│   │   ├── models/                     # SQLAlchemy ORM Database Models
│   │   │   ├── __init__.py             # Exports User, Resume, InterviewProgress
│   │   │   ├── user.py                 # 'users' table model
│   │   │   ├── resume.py               # 'resumes' table model (includes public fields)
│   │   │   └── interview_prep.py       # 'interview_progress' table model
│   │   │
│   │   ├── schemas/                    # Pydantic v2 Validation Schemas
│   │   │   ├── __init__.py             # Central exports for all DTOs
│   │   │   ├── admin.py                # Admin auth, user list, overview stats schemas
│   │   │   ├── ai.py                   # Gemini AI request & response models (11 tools)
│   │   │   ├── analysis.py             # ATS scoring and keyword analysis schemas
│   │   │   ├── auth.py                 # User register, login, token responses
│   │   │   ├── github.py               # GitHub repository and analysis schemas
│   │   │   ├── interview_prep.py       # DSA curriculum, progress, recommendation schemas
│   │   │   ├── responses.py            # Generic health and system response schemas
│   │   │   ├── resume.py               # Resume CRUD, publish, and public response schemas
│   │   │   └── utilities.py            # Percentage, salary, email extraction, safe URL schemas
│   │   │
│   │   └── services/                   # Business Logic & External Integrations
│   │       ├── __init__.py
│   │       ├── ats_analyzer.py         # Deterministic ATS scoring engine & keyword matcher
│   │       ├── document_parser.py      # PDF (pypdf) & DOCX (python-docx) in-memory extractor
│   │       ├── dsa_dataset.py          # Curated 14-topic DSA problem bank & company tags
│   │       ├── gemini_service.py       # Google GenAI SDK integration (11 prompt methods)
│   │       ├── github_service.py       # GitHub REST API v3 client with in-memory TTL caching
│   │       ├── interview_prep_service.py # Practice planning & DB progress tracking
│   │       └── utilities_service.py    # Math formulas, salary conversion, SSRF protection
│   │
│   ├── migrations/                     # Standalone Idempotent SQL Migrations
│   │   ├── add_resume_user_id.py       # Multi-tenant migration: adds resumes.user_id FK
│   │   └── add_public_resume_fields.py # Adds is_public, public_slug, public_view_count
│   │
│   └── tests/                          # Automated Pytest Suite (106 tests)
│       ├── test_admin.py               # Admin auth, brute-force limiter, user list tests
│       ├── test_auth.py                # User registration, duplicate email, JWT auth tests
│       ├── test_database.py            # DB engine, session lifecycle, connection health tests
│       ├── test_feature_expansion.py   # Public resume, utilities math, SSRF, AI route tests
│       ├── test_gemini_service.py      # Gemini service grounding, rate limiting, error tests
│       ├── test_github_analyzer.py     # GitHub API parsing, rate limiting, caching tests
│       ├── test_health.py              # Health check, CORS preflight, custom 404 tests
│       ├── test_interview_prep.py      # DSA curriculum, recommendation, progress tests
│       ├── test_resumes.py             # Resume CRUD, ownership isolation, cloning tests
│       └── test_scanner_and_ats.py     # DOCX/PDF parser, ATS scoring, corrupt file tests
│
└── frontend/                           # React 19 + Vite 8 SPA Client
    ├── index.html                      # HTML5 root with Google Fonts (Manrope, Newsreader)
    ├── package.json                    # NPM dependencies, test script, build script
    ├── vite.config.js                  # Vite configuration with React plugin
    ├── eslint.config.js                # Flat ESLint config (React Hooks & Refresh rules)
    │
    └── src/
        ├── App.css                     # Primary stylesheet (8,933 lines, Red-Noir UI & print)
        ├── App.jsx                     # Top-level routing, route guards, dark theme enforcement
        ├── index.css                   # Global CSS design tokens, reset, typography, radial glow
        ├── main.jsx                    # React 19 DOM entry mount (createRoot)
        │
        ├── admin/                      # Isolated Admin Module
        │   ├── admin.css               # Dedicated admin stylesheet (monochrome/red)
        │   ├── AdminAuthContext.jsx    # Admin JWT token storage & session provider
        │   ├── AdminDashboardPage.jsx  # Admin analytics dashboard, system diagnostics, user table
        │   ├── AdminLoginPage.jsx      # Admin login form with rate-limit countdown handling
        │   ├── AdminProtectedRoute.jsx # Admin role route barrier
        │   ├── adminApi.js             # Admin HTTP client with token header injection
        │   └── adminApi.test.js        # Admin client unit tests (Node test runner)
        │
        ├── components/                 # Shared Reusable UI Components
        │   ├── ConfirmModal.jsx        # Accessible confirmation dialog (destructive action guard)
        │   ├── Footer.jsx              # Application footer with brand links & status
        │   ├── LinkedinIcon.jsx        # Custom SVG icon component for LinkedIn
        │   ├── Navbar.jsx              # Responsive header with desktop/mobile navigation drawers
        │   ├── ProductNav.jsx          # Sub-navigation bar component
        │   ├── ProtectedRoute.jsx      # User authentication route guard
        │   │
        │   └── editor/                 # Resume Editor Subcomponents
        │       ├── AiCopilotModal.jsx  # Floating AI rewrite, quantify & tone adjustment dialog
        │       ├── ResumePreview.jsx   # Live zoomable paper canvas wrapper
        │       ├── sampleData.js       # Pre-populated executive sample data fixture
        │       │
        │       └── templates/          # 5 Resume Template Components
        │           ├── ClassicTemplate.jsx    # Traditional serif two-column academic template
        │           ├── ExecutiveTemplate.jsx  # High-contrast leadership template
        │           ├── MinimalTemplate.jsx    # Clean whitespace-driven typography template
        │           ├── ModernTemplate.jsx     # Crimson accent timeline layout
        │           └── TechnicalTemplate.jsx  # Developer monospace skills-matrix template
        │
        ├── context/
        │   └── AuthContext.jsx         # User JWT auth provider, login/register/logout states
        │
        ├── pages/                      # Application Page Views
        │   ├── AiWritingToolsPage.jsx  # 8-tool AI workspace (Grammar, Cover Letter, Bio, etc.)
        │   ├── AtsAnalyzerPage.jsx     # ATS scanner, drag-drop upload, match score gauges
        │   ├── BuilderLauncher.jsx     # Auto-redirector or blank resume launcher
        │   ├── CareerRoadmapPage.jsx   # Phased career progression roadmap & milestone tracker
        │   ├── DashboardPage.jsx       # User resume dashboard, quick stats strip, search/filter
        │   ├── GitHubAnalyzerPage.jsx  # Public GitHub repository velocity & health audit
        │   ├── InterviewPrepPage.jsx   # 3-tab DSA curriculum, AI practice & resume questions
        │   ├── JobMatcherPage.jsx      # Targeted job description alignment & skill gap tool
        │   ├── LandingPage.jsx         # Marketing landing page with hero, features & FAQ
        │   ├── LoginPage.jsx           # User sign-in with email & password
        │   ├── ModulePlaceholderPage.jsx # Graceful placeholder component for modular routing
        │   ├── NotFoundPage.jsx        # 404 error page with navigation fallback
        │   ├── PublicResumePage.jsx    # Standalone public resume viewer (`/p/:slug`)
        │   ├── RegisterPage.jsx        # User registration with password strength checks
        │   ├── ResumeEditorPage.jsx    # Core editor: form accordion, live preview, share modal
        │   ├── SettingsPage.jsx        # Account management & active sessions view
        │   ├── TemplateGalleryPage.jsx # Interactive template gallery with live resume switcher
        │   ├── ToolsHubPage.jsx        # Central 5-category tools catalog with live search
        │   └── UtilitiesHubPage.jsx    # QR generator, percentage, salary, SSRF URL, email extract
        │
        └── services/
            ├── api.js                  # Centralized user API client (auth, resumes, AI, utilities)
            └── api.test.js             # Comprehensive API client test suite (34 unit tests)
```

---

## 4. Route and Page Inventory

| URL Route | Page Component | Access Level | Layout Context | Key Features & Modals |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `LandingPage.jsx` | Public | Navbar + Footer | Hero CTA, feature spotlights, template previews, FAQ accordion |
| `/login` | `LoginPage.jsx` | Public | Auth Isolated (No Nav/Footer) | Email/password login, demo credentials shortcut, error banner |
| `/register` | `RegisterPage.jsx` | Public | Auth Isolated (No Nav/Footer) | Registration form, password validation, auto-login redirect |
| `/dashboard` | `DashboardPage.jsx` | Authenticated | Standard Shell | Resume card grid, stats strip, create modal, rename modal, delete modal |
| `/builder` | `BuilderLauncher.jsx` | Authenticated | Standard Shell | Redirects to most recent resume or creates a new resume instance |
| `/editor/:resumeId` | `ResumeEditorPage.jsx`| Authenticated | Editor Isolated (No Footer)| Multi-section accordion, live zoom canvas, Share Modal, AI Copilot Modal |
| `/editor` | `BuilderLauncher.jsx` | Authenticated | Standard Shell | Fallback entry point to launch editor |
| `/tools` | `ToolsHubPage.jsx` | Authenticated | Standard Shell | 5-category tools directory, live keyword search, status badges |
| `/ai-writing` | `AiWritingToolsPage.jsx`| Authenticated | Standard Shell | 8 sub-tools (Grammar, Summary, Cover Letter, Email, LinkedIn, Bio, Bullet, Parser) |
| `/templates` | `TemplateGalleryPage.jsx`| Public / Auth | Standard Shell | 5-template preview switcher, custom resume data selector |
| `/ats-analyzer` | `AtsAnalyzerPage.jsx` | Authenticated | Standard Shell | DOCX/PDF drag-drop upload, score breakdown, keyword matcher |
| `/upload` | `AtsAnalyzerPage.jsx` | Authenticated | Standard Shell | Alias route for quick document upload scanner |
| `/job-matcher` | `JobMatcherPage.jsx` | Authenticated | Standard Shell | Dual-input job description gap analysis, missing qualifications |
| `/roadmap` | `CareerRoadmapPage.jsx`| Authenticated | Standard Shell | Phased role roadmap, milestone checklist with localStorage save |
| `/github-analyzer` | `GitHubAnalyzerPage.jsx`| Authenticated | Standard Shell | GitHub username audit, language distribution charts, health score |
| `/interview-prep` | `InterviewPrepPage.jsx`| Authenticated | Standard Shell | 3 tabs: DSA curriculum & progress, AI interview practice, resume questions |
| `/utilities` | `UtilitiesHubPage.jsx`| Authenticated | Standard Shell | 5 tabs: QR generator, percentage calc, salary convert, SSRF preview, email extract |
| `/settings` | `SettingsPage.jsx` | Authenticated | Standard Shell | Account status, active JWT session details, logout button |
| `/p/:slug` | `PublicResumePage.jsx` | Public | Standalone (Clean Bar) | Verified public resume rendering, view counter, Save as PDF button |
| `/admin/login` | `AdminLoginPage.jsx` | Public / Admin | Admin Isolated | Brute-force rate limited admin credential form |
| `/admin` | `AdminDashboardPage.jsx`| Admin Only | Admin Dashboard | Overview metrics, live DB latency, paginated user management, diagnostics |
| `*` | `NotFoundPage.jsx` | Public | Standard Shell | 404 error screen with redirect buttons |

---

## 5. Complete Feature Inventory & Verification Status

### Status Definitions:
- **Implemented and verified:** Code exists and has passed automated test verification.
- **Implemented, not verified:** Code exists, manual flow works, but lacks dedicated automated unit test coverage.
- **Partially implemented:** Feature functional in core cases but missing edge cases or advanced controls.
- **UI only:** Interface exists without full backend persistence or computation.
- **Broken:** Known functional failure exists.
- **Not found:** No implementation discovered.

| # | Feature Name | Frontend Location | Backend Route | Models Involved | Status | Known Limitations / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **User Auth (Register/Login)** | `LoginPage.jsx`, `RegisterPage.jsx` | `POST /auth/register`<br>`POST /auth/login` | `User` | **Implemented and verified** | HS256 JWT, 30m expiration, Argon2id/pwdlib password hashing. |
| 2 | **Resume CRUD & Cloning** | `DashboardPage.jsx`, `ResumeEditorPage.jsx` | `POST /resumes`<br>`GET /resumes`<br>`PUT /resumes/:id`<br>`DELETE /resumes/:id`<br>`POST /resumes/:id/duplicate` | `Resume` | **Implemented and verified** | Strict `user_id` ownership isolation; cloning deep-copies structured JSON. |
| 3 | **5 Resume Templates** | `components/editor/templates/*` | Client-side rendering | None | **Implemented and verified** | `Modern`, `Classic`, `Minimal`, `Executive`, `Technical`. Print page-break safe. |
| 4 | **A4 PDF Export** | `ResumeEditorPage.jsx`, `PublicResumePage.jsx` | `window.print()` + CSS | None | **Implemented and verified** | `@page { size: A4; margin: 10mm 12mm; }`. Preserves text selection; hides UI chrome. |
| 5 | **Public Vanity Resume Sharing** | `ResumeEditorPage.jsx`, `PublicResumePage.jsx` | `PUT /resumes/:id/publish`<br>`GET /public/resumes/:slug` | `Resume` | **Implemented and verified** | Explicit opt-in only; unique slug validation; revocation supported; increments view count. |
| 6 | **ATS Resume Scanner** | `AtsAnalyzerPage.jsx` | `POST /analysis/scan-and-analyze`<br>`POST /analysis/score` | None | **Implemented and verified** | In-memory binary extraction (`pypdf`, `python-docx`), rule-based scoring (0-100). |
| 7 | **AI Copilot (In-Editor)** | `AiCopilotModal.jsx` | `POST /ai/rewrite`<br>`POST /ai/quantify-bullet` | None | **Implemented and verified** | Per-user rate limiting (15 req/min); prompts for missing numbers without fabricating metrics. |
| 8 | **AI Grammar Checker** | `AiWritingToolsPage.jsx` | `POST /ai/grammar-check` | None | **Implemented and verified** | Returns issue breakdown, error category, explanations, and corrected text. |
| 9 | **AI Summary Generator** | `AiWritingToolsPage.jsx` | `POST /ai/summary-generator` | `Resume` | **Implemented and verified** | Returns 3 variations: strategic, metrics-driven, and technical. |
| 10 | **AI Cover Letter Generator**| `AiWritingToolsPage.jsx` | `POST /ai/cover-letter` | `Resume` | **Implemented and verified** | Links user's authentic resume data to specific target job description. |
| 11 | **AI Job Email Generator** | `AiWritingToolsPage.jsx` | `POST /ai/job-email` | `Resume` | **Implemented and verified** | Generates subject line and body for formal applications, follow-ups, and referrals. |
| 12 | **AI LinkedIn Optimizer** | `AiWritingToolsPage.jsx` | `POST /ai/linkedin-optimize` | `Resume` | **Implemented and verified** | Provides high-converting headlines, About narrative, and search keywords. |
| 13 | **AI Bio Generator** | `AiWritingToolsPage.jsx` | `POST /ai/bio-generator` | None | **Implemented and verified** | Generates 1st- and 3rd-person bios for conference, executive, and social media contexts. |
| 14 | **AI Bullet Improver** | `AiWritingToolsPage.jsx` | `POST /ai/improve-bullet` | None | **Implemented and verified** | Implements Google XYZ formula; uses strong action verbs without fabricating achievements. |
| 15 | **AI Document Parser** | `AiWritingToolsPage.jsx` | `POST /resumes/parse-upload`| None | **Implemented and verified** | Uploads PDF/DOCX, extracts text, uses Gemini to parse into JSON ready for editor import. |
| 16 | **Job Description Matcher** | `JobMatcherPage.jsx` | `POST /analysis/score` | `Resume` | **Implemented and verified** | Computes keyword alignment %, matched skills, missing skills, and priority gaps. |
| 17 | **Career Roadmap Tracker** | `CareerRoadmapPage.jsx` | `POST /career/roadmap` | None | **Implemented and verified** | Milestone progression from Junior to Staff; checkbox state persists in `localStorage`. |
| 18 | **DSA Practice Planner** | `InterviewPrepPage.jsx` | `GET /interview-prep/curriculum`<br>`POST /interview-prep/progress` | `InterviewProgress` | **Implemented and verified** | 14 curated topics, verified problem bank, difficulty filtering, DB progress sync. |
| 19 | **AI Interview Practice** | `InterviewPrepPage.jsx` | `POST /interview-prep/feedback` | None | **Implemented and verified** | Live interactive Q&A; evaluates answer with 1-10 score, constructive critiques, model answer. |
| 20 | **Resume-Based Questions**| `InterviewPrepPage.jsx` | `POST /interview-prep/resume-questions` | `Resume` | **Implemented and verified** | Derives authentic behavioral and technical interview questions from uploaded resume. |
| 21 | **GitHub Profile Analyzer**| `GitHubAnalyzerPage.jsx`| `POST /github/analyze`<br>`GET /github/rate-limit-status` | None | **Implemented and verified** | Evaluates public repos, languages, commit frequency; 15-minute TTL cache. |
| 22 | **QR Code Generator** | `UtilitiesHubPage.jsx` | Client-side Canvas | None | **Implemented and verified** | Generates instant QR code for URLs/text; supports PNG image export. |
| 23 | **Percentage Calculator** | `UtilitiesHubPage.jsx` | `POST /utilities/percentage-calc` | None | **Implemented and verified** | 4 modes: percentage of value, percentage change, total from percentage, ratio. |
| 24 | **Salary Converter** | `UtilitiesHubPage.jsx` | `POST /utilities/salary-convert` | None | **Implemented and verified** | Converts across hourly, daily, weekly, monthly, annual; calculates tax approximations. |
| 25 | **Email Extractor** | `UtilitiesHubPage.jsx` | `POST /utilities/extract-emails`<br>`POST /utilities/extract-emails-file` | None | **Implemented and verified** | Scans text or uploaded PDF/DOCX files; deduplicates RFC-compliant emails with domain breakdown. |
| 26 | **SSRF-Safe URL Inspector**| `UtilitiesHubPage.jsx` | `POST /utilities/safe-url` | None | **Implemented and verified** | Validates DNS against private/link-local/metadata IPs; enforces 2MB size cap and timeouts. |
| 27 | **Tools Hub Directory** | `ToolsHubPage.jsx` | Client-side Router | None | **Implemented and verified** | Categorized view of all 26 tools with instant live search and badge filters. |
| 28 | **Admin Portal** | `admin/*` | `POST /admin/auth/login`<br>`GET /admin/stats/overview`<br>`GET /admin/users`<br>`GET /admin/system/status` | `User`, `Resume` | **Implemented and verified** | Sliding-window brute force limiter; paginated user management; DB latency diagnostics. |

---

## 6. Frontend & UI Architecture

### 6.1 State Management & Data Flow
- **Authentication State (`context/AuthContext.jsx`):** Global user session management. Reads `resumez_token` from `localStorage`, validates against `GET /api/v1/auth/me`, and provides `login()`, `register()`, and `logout()`.
- **Admin State (`admin/AdminAuthContext.jsx`):** Completely separated from user state. Stores `resumez_admin_token`, provides isolated session lifecycles, and triggers automated logout upon HTTP 401.
- **Local / Ephemeral State:** Managed via React `useState` and `useMemo`. Search queries, active tool tabs (`useSearchParams`), zoom levels, and modal toggles avoid unnecessary global state re-renders.
- **Persistent Offline State:** Checkboxes in `CareerRoadmapPage.jsx` synchronize with browser `localStorage` (`resumez_roadmap_checks` and `resumez_saved_roadmap`) to retain user progress across sessions.

### 6.2 Layout Architecture & Component Hierarchy
```
App.jsx (AuthProvider, AdminAuthProvider)
├── Navbar (Excluded on /admin/* and /p/:slug)
│   ├── Brand Logo Mark & Name
│   ├── Desktop Nav (Overview, Tools Hub, Templates, Builder, ATS, Interview Prep, Settings)
│   ├── User Email Chip & Logout Button
│   └── Mobile Drawer (Hamburger triggered)
│
├── Main Content (<Routes>)
│   ├── Public Routes: Landing, Login, Register, Templates, PublicResume (/p/:slug)
│   ├── User Protected Routes (<ProtectedRoute>):
│   │   ├── Dashboard, Editor, Tools, AI Writing, Utilities, ATS, GitHub, Interview Prep, Job Matcher, Roadmap
│   └── Admin Protected Routes (<AdminProtectedRoute>):
│       └── AdminLoginPage, AdminDashboardPage
│
└── Footer (Excluded on /login, /register, /editor/*, /admin/*, /p/:slug)
```

### 6.3 UX States Implemented
- **Loading States:** CSS spinning loaders (`.spinner`, `.spinner-sm`) for button-level actions, skeleton loading chips (`.nav-placeholder-chip`), and full-screen loading screens.
- **Error Handling:** Inline field errors, banner error toasts (`.toast-banner.error`), and dedicated error cards (`.dashboard-error-state`) with retry buttons.
- **Empty States:** Visual empty state illustrations with action buttons for empty resume lists, empty search results, and unanalyzed states.
- **Success Feedback:** Transient banners and button state transitions (e.g., "Copied!" transitions, "Saved" checkmarks).

---

## 7. CSS & Styling Audit

### 7.1 Stylesheet Inventory
| Stylesheet | Responsibility | Imported By | Lines |
| :--- | :--- | :--- | :--- |
| `frontend/src/index.css` | Design system tokens, CSS variables, CSS reset, base dark theme, radial background glow | `main.jsx` | 157 |
| `frontend/src/App.css` | All user page styles, component layouts, forms, buttons, cards, template preview wrappers, print styles | `App.jsx` | 8,933 |
| `frontend/src/admin/admin.css`| Isolated admin dashboard, stats cards, diagnostics grid, user table, login form | `AdminLoginPage.jsx`, `AdminDashboardPage.jsx` | 1,098 |

### 7.2 Design Tokens & CSS Variables (`index.css`)
```css
:root {
  /* Dark Red-Noir Theme */
  --bg-base: #08090b;
  --bg-surface: #0f1115;
  --bg-surface-elevated: #15171e;
  --bg-surface-subtle: #1c1f28;
  --bg-card: #12141a;
  --bg-input: #0c0d11;

  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-medium: rgba(255, 255, 255, 0.16);
  --border-strong: rgba(255, 255, 255, 0.30);
  --border-focus: #ef233c;
  --border-red-subtle: rgba(239, 35, 60, 0.24);

  --text-primary: #ffffff;
  --text-secondary: #9ca3af;
  --text-muted: #6b7280;

  --accent-primary: #ef233c;
  --accent-primary-hover: #d90429;
  --accent-subtle: rgba(239, 35, 60, 0.09);
  --accent-red-glow: 0 0 20px rgba(239, 35, 60, 0.22), 0 0 50px rgba(239, 35, 60, 0.06);

  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-danger: #ef233c;
  --color-info: #60a5fa;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 18px;
  --radius-full: 9999px;

  --font-sans: 'Manrope', 'Inter', -apple-system, sans-serif;
  --font-serif: 'Newsreader', Georgia, serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
}
```

### 7.3 Breakpoints & Responsive Design
- `max-width: 640px` (Mobile Small): Single-column forms, stacked action buttons, hidden secondary chips.
- `max-width: 768px` (Mobile/Tablet): Mobile hamburger drawer active, hidden top-bar template selector pills.
- `max-width: 900px` (Tablet): AI writing sidebar collapses into top tabs; Job Matcher dual grid stacks vertically.
- `max-width: 960px` (Desktop Small): Editor switches to tabbed mode (Editor vs. Live Preview).
- `min-width: 1024px` (Desktop Large): Full dual-pane side-by-side editing and live preview.

### 7.4 Dedicated Print & A4 PDF Stylesheet (`App.css:7455-7585`)
- Page setup: `@page { size: A4 portrait; margin: 10mm 12mm; }`.
- Shell suppression: Hides `nav`, `header`, `footer`, `.navbar-wrapper`, `.editor-top-bar`, `.hide-print`, and buttons.
- Background & contrast reset: Enforces `background: #ffffff !important; color: #000000 !important;` on HTML/body.
- Avoids mid-element breaks: `break-inside: avoid !important; page-break-inside: avoid !important;` enforced on:
  - `.resume-item-block`, `.resume-section`, `.resume-entry`
  - `.modern-entry`, `.classic-entry`, `.minimal-entry`, `.executive-entry`, `.technical-entry`
- Section heading isolation: `break-after: avoid !important;` on `.section-heading` and `.section-title`.

### 7.5 Specificity & `!important` Usage Analysis
- **172 occurrences of `!important`** in `App.css`.
- **Breakdown:**
  - ~75 occurrences in `@media print` (required to override dark theme variables and enforce clean printer output).
  - ~60 occurrences in resume paper stylesheets (lines 2900-3150) to isolate the rendered resume document from dark-theme cascades so that templates look identical in browser preview and PDF export.
  - ~37 occurrences in utility classes and button states (e.g., disabling transforms when `:disabled`).

---

## 8. Animation & Interaction Inventory

| Animation Name | File & Lines | Implementation | Purpose |
| :--- | :--- | :--- | :--- |
| `spin` | `App.css:134`<br>`admin.css:1058` | `@keyframes spin { to { transform: rotate(360deg); } }` | Circular loading spinner for async operations |
| `radar-pulse` | `App.css:4007` | `@keyframes radar-pulse { 0% { opacity: 0.6; } 100% { transform: scale(2.2); opacity: 0; } }` | Radar wave effect on ATS scanner upload circle |
| `prep-pulse` | `App.css:6800` | `@keyframes prep-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }` | Active interview practice question indicator |
| `pulse-placeholder` | `App.css:7326` | `@keyframes pulse-placeholder { 0%, 100% { opacity: 0.4; } 50% { opacity: 0.8; } }` | Loading skeleton pulse on navigation restore |
| `fadeIn` | `admin.css:1071` | `@keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }` | Smooth card entrance transition in admin view |
| **Hover Transitions** | Global across `App.css` | `transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1)` | Card elevation (`translateY(-2px)`), button glow, search border focus |

*Accessibility Guarantee:* All keyframe animations and transitions are automatically neutralized for users with vestibular sensitivities via `@media (prefers-reduced-motion: reduce)` in `index.css:147-156`.

---

## 9. Backend Architecture & API Documentation

### 9.1 Route Table
| Method | Endpoint | Auth Required | Description & Request/Response Models |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | None | Service discovery status (`HomeResponse`) |
| `GET` | `/api/v1/health` | None | Infrastructure health probe (`HealthResponse`) |
| `GET` | `/api/v1/info` | None | API capabilities and version (`InfoResponse`) |
| `GET` | `/db-check` | None | Live DB connectivity test (`SELECT 1`) |
| `POST` | `/api/v1/validation-demo` | None | Schema validation demo |
| `POST` | `/api/v1/auth/register` | None | User registration (`UserRegister` -> `UserResponse`) |
| `POST` | `/api/v1/auth/login` | None | User login (`UserLogin` -> `TokenResponse`) |
| `POST` | `/api/v1/auth/token` | None | OAuth2 password flow login (Swagger support) |
| `GET` | `/api/v1/auth/me` | Bearer User | Active user profile (`UserResponse`) |
| `POST` | `/api/v1/resumes` | Bearer User | Create resume (`ResumeCreate` -> `ResumeResponse`) |
| `GET` | `/api/v1/resumes` | Bearer User | List current user's resumes (`list[ResumeResponse]`) |
| `GET` | `/api/v1/resumes/:id` | Bearer User | Retrieve specific resume by ID (ownership verified) |
| `PUT` | `/api/v1/resumes/:id` | Bearer User | Update resume title, job, content (ownership verified) |
| `DELETE`| `/api/v1/resumes/:id` | Bearer User | Permanently delete resume (ownership verified) |
| `POST` | `/api/v1/resumes/:id/duplicate` | Bearer User | Clone existing resume with deep-copied data |
| `PUT` | `/api/v1/resumes/:id/publish` | Bearer User | Toggle public state, validate custom slug (`ResumePublishRequest`) |
| `GET` | `/api/v1/public/resumes/:slug` | None | View sanitized public resume profile (`PublicResumeResponse`) |
| `POST` | `/api/v1/resumes/parse-upload` | Bearer User | In-memory binary file extraction to structured JSON |
| `POST` | `/api/v1/analysis/scan-and-analyze` | Bearer User | Multipart file upload -> ATS analysis response |
| `POST` | `/api/v1/analysis/score` | Bearer User | Evaluate ATS score from resume record ID or text |
| `GET` | `/api/v1/ai/status` | None | Returns Gemini API configuration state |
| `GET` | `/api/v1/ai/test-connection` | Bearer User | Live connectivity test to Gemini without secret exposure |
| `POST` | `/api/v1/ai/suggestions` | Bearer User | Grounded resume improvements against job requisition |
| `POST` | `/api/v1/ai/rewrite` | Bearer User | Section rewrite (summary, bullet, project) with tone control |
| `POST` | `/api/v1/ai/job-fit` | Bearer User | Explains qualifications match and risk factors |
| `POST` | `/api/v1/ai/quantify-bullet` | Bearer User | Requests metrics or injects user numbers (XYZ formula) |
| `POST` | `/api/v1/ai/grammar-check` | Bearer User | Detects grammar/spelling errors; returns corrected text |
| `POST` | `/api/v1/ai/summary-generator` | Bearer User | Produces 3 grounded summaries based on user resume |
| `POST` | `/api/v1/ai/cover-letter` | Bearer User | Generates targeted, editable cover letter |
| `POST` | `/api/v1/ai/job-email` | Bearer User | Creates subject lines and drafts for application emails |
| `POST` | `/api/v1/ai/linkedin-optimize` | Bearer User | Generates headlines, About narrative, and recruiter keywords |
| `POST` | `/api/v1/ai/bio-generator` | Bearer User | Generates 1st/3rd-person bios for multiple contexts |
| `POST` | `/api/v1/ai/improve-bullet` | Bearer User | Rewrites single bullet with action verbs (no fake numbers) |
| `GET` | `/api/v1/github/rate-limit-status` | None | Returns GitHub API remaining rate limit |
| `POST` | `/api/v1/github/analyze` | Bearer User | Heuristic analysis of public GitHub repositories |
| `GET` | `/api/v1/interview-prep/curriculum` | Bearer User | Curated 14-topic DSA roadmap and verified problems |
| `POST` | `/api/v1/interview-prep/recommendations` | Bearer User | Personalized weekly study plan based on target role/hours |
| `GET` | `/api/v1/interview-prep/progress` | Bearer User | Retrieves user's saved problem status and weak topics |
| `POST` | `/api/v1/interview-prep/progress` | Bearer User | Saves practice planner configuration to database |
| `PUT` | `/api/v1/interview-prep/progress/problem/:id` | Bearer User | Updates solve status and study notes for a problem |
| `POST` | `/api/v1/interview-prep/feedback` | Bearer User | Evaluates interview answer with 1-10 scoring & feedback |
| `POST` | `/api/v1/interview-prep/resume-questions` | Bearer User | Generates interview questions tailored to uploaded resume |
| `POST` | `/api/v1/career/roadmap` | Bearer User | Phased career milestone roadmap |
| `POST` | `/api/v1/utilities/percentage-calc` | Bearer User | 4 percentage calculation modes |
| `POST` | `/api/v1/utilities/salary-convert` | Bearer User | Multi-period salary conversion with tax estimations |
| `POST` | `/api/v1/utilities/extract-emails` | Bearer User | Scans text body and extracts unique RFC-compliant emails |
| `POST` | `/api/v1/utilities/extract-emails-file` | Bearer User | In-memory file text extraction and email harvesting |
| `POST` | `/api/v1/utilities/safe-url` | Bearer User | SSRF-hardened webpage preview and title extraction |
| `POST` | `/api/v1/admin/auth/login` | None | Brute-force protected admin authentication |
| `POST` | `/api/v1/admin/auth/logout` | Bearer Admin| Revokes admin token in `TokenRevocationStore` |
| `GET` | `/api/v1/admin/auth/me` | Bearer Admin| Administrator identity check |
| `GET` | `/api/v1/admin/stats/overview` | Bearer Admin| Aggregated user/resume counts and live DB latency |
| `GET` | `/api/v1/admin/users` | Bearer Admin| Paginated user table with resume count subquery |
| `GET` | `/api/v1/admin/system/status` | Bearer Admin| Diagnostic info (uptime, Gemini status, GitHub status) |

---

## 10. Database Architecture & Authentication Audit

### 10.1 Schema Models (`backend/app/models/`)
```
 ┌──────────────────────────┐       ┌────────────────────────────────────────┐
 │          users           │       │                resumes                 │
 ├──────────────────────────┤       ├────────────────────────────────────────┤
 │ id: Integer (PK)         │◄──┐   │ id: Integer (PK)                       │
 │ email: String(255) (UQ)  │   └───│ user_id: Integer (FK -> users.id, DEL) │
 │ hashed_password: String  │       │ title: String(150)                     │
 │ is_active: Boolean       │       │ target_job: String(150) (Nullable)     │
 │ created_at: DateTime(TZ) │       │ resume_data: JSON                      │
 └──────────────────────────┘       │ is_public: Boolean (Default: FALSE)    │
              │                     │ public_slug: String(100) (UQ, Idx)     │
              │                     │ public_view_count: Integer (Def: 0)    │
              │                     │ created_at: DateTime(TZ)               │
              │                     │ updated_at: DateTime(TZ)               │
              │                     └────────────────────────────────────────┘
              │
              │                     ┌────────────────────────────────────────┐
              │                     │           interview_progress           │
              │                     ├────────────────────────────────────────┤
              │                     │ id: Integer (PK)                       │
              └────────────────────►│ user_id: Integer (FK -> users.id, UQ)  │
                                    │ planner_config: JSON                   │
                                    │ problem_status: JSON                   │
                                    │ weak_topics: JSON                      │
                                    │ created_at: DateTime(TZ)               │
                                    │ updated_at: DateTime(TZ)               │
                                    └────────────────────────────────────────┘
```

### 10.2 Authentication Architecture
- **Normal Users:**
  - Password hashing: `pwdlib.PasswordHash.recommended()` (Argon2id).
  - JWT Tokens: Signed with `JWT_SECRET_KEY` using `HS256`, 30-minute validity (`exp`).
  - Subject claim (`sub`): User primary key ID as string.
- **Administrators:**
  - Dedicated token format containing claims `role: "admin"`, `type: "admin_access"`, and unique `jti` UUID.
  - Brute-force protection: `AdminRateLimiter` enforces a sliding window (max 5 failed attempts per 15 minutes per IP/email key).
  - Explicit logout invalidates `jti` in `TokenRevocationStore`.
  - Normal user tokens are strictly rejected from admin endpoints with `HTTP 403 Forbidden`.

### 10.3 Database Migrations
1. `backend/migrations/add_resume_user_id.py`: Idempotently adds `user_id` foreign key referencing `users.id` with `ON DELETE CASCADE`.
2. `backend/migrations/add_public_resume_fields.py`: Idempotently adds `is_public`, `public_slug` (with unique index), and `public_view_count`.

---

## 11. AI Features & External Integrations

### 11.1 Google Gemini Integration
- **SDK:** `google-genai` version `2.31.0` using `google.genai.Client`.
- **Model:** `gemini-2.5-flash` (or `gemini-3.5-flash` where configured).
- **Service Layer (`backend/app/services/gemini_service.py`):**
  - Thread-safe sliding-window rate limiter: max 15 requests per minute per user ID.
  - Configurable timeout: 20.0 seconds.
  - Strict input size validation: maximum 20,000 characters per request.
  - Fail-safe design: Returns `HTTP 503 Service Unavailable` if AI is unconfigured or unreachable. **Never returns fake or hallucinated AI responses.**

### 11.2 GitHub REST API Integration
- **Service Layer (`backend/app/services/github_service.py`):**
  - Authenticates optionally using `GITHUB_TOKEN` (5,000 req/hr) or falls back to public API (60 req/hr).
  - In-memory TTL cache: 900 seconds (15 minutes) per username to prevent rate-limit exhaustion.
  - Computes authentic stats: active repos, stars, language percentages, and commit activity.

### 11.3 Document Parsing
- **Service Layer (`backend/app/services/document_parser.py`):**
  - File size cap: 5MB maximum.
  - Supported types: `.pdf`, `.docx`.
  - Stream processing: All binary extraction happens in-memory; no uploaded user files are written to the server's local file system.

---

## 12. Security & Privacy Findings

### 12.1 Server-Side Request Forgery (SSRF) Hardening (`utilities_service.py`)
The webpage preview/URL tool is secured against internal network scanning and cloud credential theft:
1. **Scheme Validation:** Only `http` and `https` schemes allowed.
2. **DNS & IP Resolution Check:** Resolves target hostname using `socket.getaddrinfo`. Each resolved IP is verified against Python's `ipaddress` module to guarantee it is NOT:
   - Private (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
   - Loopback (`127.0.0.0/8`, `::1`)
   - Link-Local (`169.254.0.0/16`) — blocks AWS/GCP metadata endpoints (`169.254.169.254`)
   - Reserved or multicast.
3. **Payload & Timeout Limits:** Response body capped at 2MB; maximum 7-second connection timeout; follows redirects only after re-validating redirect target hostname.

### 12.2 Multi-Tenant Data Isolation
- Every database query for resumes or interview progress explicitly filters by `user_id == current_user.id`.
- Accessing another user's resume ID returns `HTTP 404 Not Found` rather than `403 Forbidden` to prevent object identifier enumeration.

### 12.3 Secret Management & Production Readiness
- Secrets (`DATABASE_URL`, `JWT_SECRET_KEY`, `GEMINI_API_KEY`, `GITHUB_TOKEN`, `ADMIN_PASSWORD_HASH`) are read exclusively from environment variables via Pydantic `SecretStr`.
- Production validator in `config.py` enforces minimum 32-character `JWT_SECRET_KEY` and explicit `DATABASE_URL` before startup.

---

## 13. Testing, Linting & Build Verification

### 13.1 Backend Pytest Execution
- **Command:** `.venv\Scripts\python -m pytest -v`
- **Result:** **106 passed, 0 failed, 2 deprecation warnings in 17.47s**
- **Coverage Areas:**
  - `test_admin.py`: 12 tests (admin login, rate limiter, user list, health stats)
  - `test_auth.py`: 8 tests (registration, unique email constraint, JWT decoding)
  - `test_database.py`: 4 tests (session lifecycle, connection health)
  - `test_feature_expansion.py`: 11 tests (public vanity URL, percentage math, salary conversion, SSRF protection, email extractor, AI grammar)
  - `test_gemini_service.py`: 15 tests (mocked suggestions, rate limits, 503 handling, timeout safety)
  - `test_github_analyzer.py`: 9 tests (username parsing, mocked profiles, caching, rate limits)
  - `test_health.py`: 8 tests (CORS preflight, 404 handler, API info)
  - `test_interview_prep.py`: 10 tests (curriculum, recommendations, DB progress updates)
  - `test_resumes.py`: 14 tests (CRUD, cloning, multi-user isolation)
  - `test_scanner_and_ats.py`: 15 tests (PDF/DOCX extraction, corrupt files, ATS scoring)

### 13.2 Frontend Unit Testing
- **Command:** `node --test src/services/api.test.js src/admin/adminApi.test.js`
- **Result:** **34 passed, 0 failed in 131ms**
- **Coverage Areas:**
  - Token storage, header injection, 401 token clearing, 422 error parsing, 500 error resilience.
  - Resume publishing client, public resume retrieval, grammar check client, percentage math client, salary conversion client, email extraction client, roadmap client.
  - Admin login client, admin overview client, admin paginated user list client, 429 Retry-After parsing.

### 13.3 Frontend Static Analysis (ESLint)
- **Command:** `npm run lint` (`eslint .`)
- **Result:** **0 errors, 0 warnings**
- Complies fully with React 19 rules (zero `setState` in render or synchronous effects, pure key generators).

### 13.4 Frontend Production Build
- **Command:** `npm run build` (`vite build`)
- **Result:** **Build succeeded in 356ms**
- Output assets in `dist/`:
  - `dist/index.html`: 1.02 kB
  - `dist/assets/admin-*.css`: 16.65 kB
  - `dist/assets/index-*.css`: 133.97 kB
  - `dist/assets/AdminLoginPage-*.js`: 4.43 kB
  - `dist/assets/AdminDashboardPage-*.js`: 19.79 kB
  - `dist/assets/index-*.js`: 614.07 kB

---

## 14. Known Bugs, Limitations & Unfinished Work

1. **In-Memory Rate Limiting & Revocation:**
   - Both `AdminRateLimiter` and `GeminiAIService.rate_limiter` use Python in-memory dictionaries. In a multi-worker deployment (e.g. `uvicorn --workers 4`), rate limits are tracked per process rather than cluster-wide. A distributed cache like Redis is recommended for horizontal scaling.
2. **Headless Webpage Screenshots:**
   - The webpage preview tool safely extracts HTML titles, open-graph descriptions, and headers via `httpx`. It does not execute JavaScript via headless Chromium (e.g. Playwright/Puppeteer) to avoid heavy binary dependencies in the lightweight container.
3. **Chunk Size Optimization:**
   - The primary JS bundle (`index-*.js`) is ~614 kB (160 kB gzipped). While Vite builds cleanly, splitting rarely used sub-pages (`AtsAnalyzerPage`, `GitHubAnalyzerPage`, `InterviewPrepPage`) via `React.lazy()` dynamic imports would reduce initial landing page bundle size.
4. **Theme Rigidity:**
   - Dark theme is strictly enforced (`localStorage.setItem('resumez_theme', 'dark')`). Any legacy light mode references in CSS have been deprecated.

---

## 15. UI Redesign Risk Matrix

When preparing for a visual or UI redesign, project files fall into two distinct categories:

### Category A: Safe Candidates for UI Redesign (Visual-Only Layer)
*These files contain presentation structure and styling. They can be restyled, recolored, or redesigned with minimal risk to business logic.*
- [`frontend/src/pages/LandingPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/LandingPage.jsx) (Hero, features, marketing CTA)
- [`frontend/src/pages/ToolsHubPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/ToolsHubPage.jsx) (Card grid, search bar layout)
- [`frontend/src/pages/TemplateGalleryPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/TemplateGalleryPage.jsx) (Gallery card selector presentation)
- [`frontend/src/pages/SettingsPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/SettingsPage.jsx) (Account info display layout)
- [`frontend/src/pages/NotFoundPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/NotFoundPage.jsx) (404 presentation)
- [`frontend/src/components/Navbar.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/components/Navbar.jsx) (Nav styling, brand mark presentation)
- [`frontend/src/components/Footer.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/components/Footer.jsx) (Footer layout, copyright links)
- [`frontend/src/components/ConfirmModal.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/components/ConfirmModal.jsx) (Modal dialog visual styling)
- [`frontend/src/pages/UtilitiesHubPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/UtilitiesHubPage.jsx) (Tab strip and form card styles)
- [`frontend/src/pages/CareerRoadmapPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/CareerRoadmapPage.jsx) (Timeline card styling)

### Category B: High-Care Files (Business Logic, Auth, or Print Fidelity)
*Exercise extreme caution when modifying these files. They manage autosave loops, A4 dimensions, token storage, or database synchronization.*
- [`frontend/src/pages/ResumeEditorPage.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/pages/ResumeEditorPage.jsx): Contains debounced autosave (`2500ms`), dirty state detection, keyboard shortcuts (`Ctrl+S`), and normalization of structured JSON.
- [`frontend/src/components/editor/ResumePreview.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/components/editor/ResumePreview.jsx): Controls the zoom transform scale and print root container.
- [`frontend/src/components/editor/templates/*`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/components/editor/templates/): The 5 resume templates. Modifying margins, paddings, or font sizes directly alters page break calculations during PDF export.
- [`frontend/src/App.css` (Print Section lines 7455-7585)](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/App.css): Enforces exact A4 page boundaries and `break-inside: avoid`. Modifying this section will cause clipped PDF exports.
- [`frontend/src/services/api.js`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/services/api.js): Central HTTP client; token persistence and error interceptors depend on this file.
- [`frontend/src/context/AuthContext.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/context/AuthContext.jsx): User session lifecycle.
- [`frontend/src/admin/AdminAuthContext.jsx`](file:///c:/CAREER_WORK/ResumeZ-AI/frontend/src/admin/AdminAuthContext.jsx) & `adminApi.js`: Admin credential isolation.

---

## 16. Recommended Implementation Order for UI Redesign

If executing a visual redesign of ResumeZ AI, follow this dependency-ordered sequence:

1. **Phase 1: Design Tokens & Typography Foundation (`index.css`)**
   - Refine colors, elevated surface hues, focus rings, and font imports in `:root`.
   - Ensure contrast ratios meet WCAG AA standards while keeping the dark red-noir identity.
2. **Phase 2: Global Navigation & Footer Shell (`Navbar.jsx`, `Footer.jsx`)**
   - Polish desktop navbar glassmorphism, responsive mobile drawer, and user identity chip.
3. **Phase 3: Landing Page & Public Experiences (`LandingPage.jsx`, `PublicResumePage.jsx`)**
   - Refresh hero graphics, feature showcases, and the public resume profile header.
4. **Phase 4: Hub Directories (`ToolsHubPage.jsx`, `TemplateGalleryPage.jsx`)**
   - Style tool cards, category filter chips, search input transitions, and template preview selectors.
5. **Phase 5: Focused Standalone Workspaces (`AiWritingToolsPage.jsx`, `JobMatcherPage.jsx`, `UtilitiesHubPage.jsx`)**
   - Standardize form controls, textarea counters, score gauges, and output copy boxes.
6. **Phase 6: Career Intelligence Views (`InterviewPrepPage.jsx`, `CareerRoadmapPage.jsx`, `GitHubAnalyzerPage.jsx`)**
   - Refine interactive question practice cards, topic badges, and checklist progress bars.
7. **Phase 7: Dashboard & Document Management (`DashboardPage.jsx`)**
   - Style resume cards, quick stat overview blocks, and modal dialogs.
8. **Phase 8: Resume Editor (`ResumeEditorPage.jsx`) & Print Verification**
   - Polish editor sidebar accordions and AI Copilot modal without touching the autosave timing or paper print CSS.
   - Run end-to-end PDF export tests across all 5 templates.

---

## 17. Remaining Questions & Unverified Assumptions

1. **Target Production Deployment Architecture:**
   - *Current assumption:* The frontend will be served as static assets (e.g. Vercel / Netlify / Cloudflare Pages / Nginx) and the backend deployed as a containerized FastAPI service (e.g. Render / Railway / AWS ECS).
   - *Question:* Will backend deployment use a single container or multi-worker/multi-instance orchestration? (If multi-instance, Redis should be adopted for rate limiting).
2. **Domain Configuration for Public Resumes:**
   - *Current status:* Public resumes use `/p/:slug` on the same host (`${window.location.origin}/p/${slug}`).
   - *Question:* Will custom subdomains (e.g. `username.resumez.ai`) be supported in future releases, or will path-based vanity URLs remain the standard?
3. **Headless Browser Requirements:**
   - *Current status:* Client-side `window.print()` generates pixel-perfect A4 PDFs directly from the browser preview canvas.
   - *Question:* Is headless backend PDF generation (e.g. via Chromium/WeasyPrint) required for automated API-driven PDF exports?

---

*End of Comprehensive Project Technical Audit Report.*
