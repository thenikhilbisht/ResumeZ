# ResumeZ AI — Production Deployment Guide (Vercel + Render + Supabase)

This guide provides exact, step-by-step instructions to deploy ResumeZ AI live to production using:
- **Frontend:** Vercel (React + Vite SPA)
- **Backend:** Render (FastAPI Web Service)
- **Database:** Supabase (Managed PostgreSQL)
- **AI Services:** Google Gemini API

---

## 1. Repository Layout & Architecture

```
ResumeZ-AI/
├── backend/                  # FastAPI Python backend
│   ├── app/
│   │   ├── api/              # API endpoints (Auth, Resumes, Interview Prep, Admin)
│   │   ├── core/             # Config, database, security
│   │   ├── models/           # SQLAlchemy models (User, Resume, InterviewProgress)
│   │   └── services/         # Gemini AI, ATS Analyzer, Document Parser, Datasets
│   ├── migrations/           # Database migration scripts
│   ├── migrate.py            # Standalone migration runner
│   ├── requirements.txt      # Python dependencies (FastAPI, SQLAlchemy, psycopg 3, etc.)
│   └── .env.example          # Backend environment variable template
├── frontend/                 # React 19 + Vite frontend
│   ├── public/               # Favicon, SVG icons, _redirects
│   ├── src/                  # Components, Pages, Services, Data
│   ├── vercel.json           # SPA routing rewrite rule
│   ├── package.json          # Vite scripts & dependencies
│   └── .env.example          # Frontend environment variable template
├── render.yaml               # Render Blueprint definition (optional 1-click deploy)
├── vercel.json               # Root SPA rewrite & build configuration
└── DEPLOYMENT.md             # This document
```

---

## 2. Step 1: Set Up Supabase PostgreSQL

### A. Create or Locate Your Supabase Project
1. Log in to [Supabase](https://supabase.com/).
2. Select your project (or create a new one).
3. Navigate to **Project Settings** (gear icon) -> **Database**.

### B. Obtain the PostgreSQL Connection String
Under **Connection string**, select the **URI** tab:
* **Recommended (Connection Pooler - Port 6543)**:
  ```
  postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
  ```
* **Direct Connection (Port 5432)**:
  ```
  postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?sslmode=require
  ```

> [!IMPORTANT]
> - Replace `[YOUR-PASSWORD]` with your actual database password.
> - Ensure `?sslmode=require` is present at the end of the URL.
> - If your connection string starts with `postgres://`, the ResumeZ AI backend automatically normalizes it to `postgresql+psycopg://`.

### C. Database Initialization & Supabase RLS Security
When the Render backend starts up with a valid `DATABASE_URL`, FastAPI's `lifespan` hook automatically runs `init_db()` (`Base.metadata.create_all` + idempotent migrations) to create any missing tables without dropping existing data.

If you prefer initializing the schema manually beforehand from your local machine:
In `backend/.env`, set:
```bash
DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
```
Then run:
```bash
cd backend
.venv\Scripts\activate      # or source .venv/bin/activate on Linux/macOS
python migrate.py
```

**Recommended Supabase Security (Row Level Security):**
ResumeZ uses its own JWT authentication via FastAPI/SQLAlchemy (`postgres` role) rather than Supabase Auth. To block unauthenticated access via Supabase's public PostgREST Data API (`anon` key) without affecting the FastAPI backend, run this in **Supabase SQL Editor** after tables are created:
```sql
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_progress ENABLE ROW LEVEL SECURITY;
```

---

## 3. Step 2: Deploy Backend to Render

### A. Create a New Web Service on Render
1. Log in to [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository (`thenikhilbisht/ResumeZ` or your fork).

### B. Configure Service Settings
| Setting | Value |
|---|---|
| **Name** | `resumez-backend` (or your preferred slug) |
| **Region** | Select region closest to your Supabase region (e.g., Oregon or Ohio) |
| **Branch** | `main` |
| **Root Directory** | `backend` *(CRITICAL)* |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install --upgrade pip && pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Plan Type** | Free or Starter |

### C. Configure Advanced Settings
* **Health Check Path:** `/health` (or `/api/v1/health`)
* **Auto-Deploy:** `Yes`

### D. Set Render Environment Variables
Under **Environment Variables**, add:

| Key | Example Value | Description |
|---|---|---|
| `PYTHON_VERSION` | `3.11.9` | Sets the Python runtime version |
| `ENVIRONMENT` | `production` | Enables strict security, hides stack traces |
| `DATABASE_URL` | `postgresql://postgres.[REF]:[PASS]@[HOST]:6543/postgres?sslmode=require` | Your Supabase connection string |
| `JWT_SECRET_KEY` | *(generate 64-char hex)* | Generate via `python -c "import secrets; print(secrets.token_hex(32))"` |
| `GEMINI_API_KEY` | `AIzaSy...` | Your Google AI Studio API key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model name |
| `AI_PROVIDER` | `auto` | `'auto'`, `'gemini'`, or `'agent_router'` |
| `AGENT_ROUTER_API_KEY` | *(optional)* | Fallback AI provider key |
| `FRONTEND_ORIGIN` | `https://your-frontend.vercel.app` | Allowed Vercel domain (update after Vercel deploy) |
| `CORS_ORIGINS` | `https://your-frontend.vercel.app` | Additional allowed origins |
| `ADMIN_EMAIL` | `admin@resumez.ai` | Admin portal username |
| `ADMIN_PASSWORD` | `[YourStrongPassword]` | Admin portal password |

*(Optional)* `GITHUB_TOKEN` for public GitHub portfolio analyzer features.

### E. Verify Backend Health
Once deployed, click your Render URL (e.g. `https://resumez-backend.onrender.com`):
* Visit `https://<your-render-url>/health` -> should return `{"status":"healthy","service":"ResumeZ AI API","environment":"production"}`
* Visit `https://<your-render-url>/api/v1/health` -> should return `{"status":"healthy","service":"resumez-ai-backend","environment":"production"}`

---

## 4. Step 3: Deploy Frontend to Vercel

### A. Import Project into Vercel
1. Log in to [Vercel](https://vercel.com/).
2. Click **Add New...** -> **Project**.
3. Select your repository.

### B. Configure Project Settings
* **Framework Preset:** `Vite`
* **Root Directory:** Click **Edit** and select `frontend` *(CRITICAL)*.
* **Build Command:** `npm run build`
* **Output Directory:** `dist`
* **Install Command:** `npm install`

### C. Set Vercel Environment Variables
Under **Environment Variables**, add:

| Key | Value | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `https://resumez-backend.onrender.com` | Your live Render backend URL (no trailing slash) |
| `VITE_API_URL` | `https://resumez-backend.onrender.com` | Redundant alias to guarantee compatibility |

> [!NOTE]
> Do NOT add `DATABASE_URL`, `JWT_SECRET_KEY`, or `GEMINI_API_KEY` to Vercel. Frontend builds only need `VITE_API_BASE_URL`.

### D. Deploy
Click **Deploy**. Vercel will install dependencies, bundle with Vite, and publish your site at `https://<project-slug>.vercel.app`.

---

## 5. Step 4: Link Frontend and Backend (CORS)

1. Copy your live Vercel URL (e.g. `https://resumez-ai.vercel.app`).
2. Go back to **Render Dashboard** -> `resumez-backend` -> **Environment**.
3. Update `FRONTEND_ORIGIN` and `CORS_ORIGINS`:
   ```
   FRONTEND_ORIGIN=https://resumez-ai.vercel.app
   CORS_ORIGINS=https://resumez-ai.vercel.app
   ```
4. Click **Save Changes**. Render will automatically redeploy with the new origin.

*(Note: The backend also has an automatic regex fallback `https://.*\.vercel\.app` allowing all Vercel preview branch deployments to connect without manual configuration.)*

---

## 6. Verification & Smoke Test Checklist

Once both services are deployed, test the complete live user workflow:

1. **Direct Navigation & Page Refresh**:
   * Navigate to `https://<your-vercel-domain>/interview-prep` and refresh the page.
   * Verify the page loads without 404s (handled by `vercel.json` SPA rewrite).
2. **User Authentication**:
   * Go to `/register` and create an account with an email and password.
   * Log out and log back in at `/login`.
   * Verify JWT token is stored and user remains logged in after refreshing the page.
3. **Resume Builder & Autosave**:
   * Create a new resume, update the candidate title and summary.
   * Verify auto-save persists data to Supabase.
   * Refresh and confirm the resume contents reload correctly.
4. **PDF Export**:
   * Open a resume and click **Export PDF / Print**.
   * Verify print dialog opens with clean black-on-white formatting.
5. **Interview Preparation Platform**:
   * Visit `/interview-prep`.
   * Open an Aptitude question, submit an answer, and verify feedback + explanation appear.
   * Open a DSA question, toggle status to "Solved", add study notes, and click "Save Notes".
   * Check "My Progress" to confirm real metrics updated.
6. **Admin Portal**:
   * Visit `/admin/login`.
   * Enter your configured `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
   * Verify system diagnostics and user metrics load.

---

## 7. Troubleshooting Common Deployment Issues

| Issue | Cause | Solution |
|---|---|---|
| **Render 502 / Application Failed to Start** | Missing `$PORT` binding or start command | Ensure Start Command is `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. |
| **Database Connection Error (`connect_timeout` or `psycopg`)** | Using `postgres://` or missing SSL | Ensure `DATABASE_URL` ends with `?sslmode=require`. The backend will automatically normalize the driver to `postgresql+psycopg://`. |
| **Vercel 404 on page refresh** | Missing SPA rewrite rule | Verified included in `frontend/vercel.json` (`{"source": "/(.*)", "destination": "/index.html"}`). |
| **CORS policy error in browser console** | `FRONTEND_ORIGIN` mismatch | Check Render environment variables to ensure `FRONTEND_ORIGIN` matches your exact Vercel URL without a trailing slash. |
| **Render Free Tier Cold Starts** | Free instance spins down after 15 min of inactivity | Initial request after inactivity may take 30–50 seconds. Upgrade to Render Starter ($7/mo) for persistent zero-latency uptime. |
