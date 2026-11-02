# DiscoveryOS — Complete Production Deployment Guide

This guide provides end-to-end instructions for deploying **DiscoveryOS** to production using **Vercel** (Next.js Frontend), **Render / Railway** (Django API + Celery Worker + Redis), and a managed **PostgreSQL** instance (**Neon**, **Supabase**, or **Render Postgres**).

---

## 1. Architecture Overview

```
                          ┌─────────────────────────────┐
                          │   Next.js 14 Web Frontend   │
                          │     (Hosted on Vercel)      │
                          └──────────────┬──────────────┘
                                         │ HTTPS / JWT
                                         ▼
                          ┌─────────────────────────────┐
                          │   Django REST API Server    │
                          │   (Gunicorn on Render/VM)   │
                          └──────┬───────────────┬──────┘
                                 │               │
                    SQL Queries  │               │ Async Tasks (Celery)
                                 ▼               ▼
                 ┌──────────────────┐   ┌───────────────────┐
                 │ Managed Postgres │   │  Redis Broker &   │
                 │ (Neon/Render DB) │   │   Celery Worker   │
                 └──────────────────┘   └───────────────────┘
```

---

## 2. Prerequisites & Environment Setup

1. **GitHub Repository**: Push this codebase to GitHub.
2. **Accounts Needed**:
   - [Vercel](https://vercel.com) (Frontend Hosting)
   - [Render](https://render.com) or [Railway](https://railway.app) (Backend Web + Worker + Redis)
   - [Neon.tech](https://neon.tech) / [Supabase](https://supabase.com) (or Render Managed PostgreSQL)
   - *(Optional)* [OpenAI](https://platform.openai.com) / [Google AI Studio](https://aistudio.google.com) API key for live LLM calls.

---

## 3. Step 1: Deploy Managed Database (PostgreSQL)

If using **Neon.tech**:
1. Create a project named `discoveryos-prod`.
2. Copy the connection string: `postgres://user:password@ep-xyz.region.neon.tech/discovery_os?sslmode=require`

If using **Render Managed PostgreSQL**:
1. Click **New +** $\rightarrow$ **PostgreSQL**.
2. Name: `discoveryos-postgres`, Database: `discovery_os`, User: `discovery_user`.
3. Copy the **Internal Database URL** (or External Database URL).

---

## 4. Step 2: Deploy Backend & Celery Worker on Render

### Method A: 1-Click Blueprint (Recommended)
Render natively supports `render.yaml`:
1. In Render Dashboard, click **New +** $\rightarrow$ **Blueprint**.
2. Connect your GitHub repository.
3. Render automatically provisions:
   - `discoveryos-backend` (Web service running Gunicorn)
   - `discoveryos-celery-worker` (Background worker)
   - `discoveryos-redis` (Redis cache & message queue)
   - `discoveryos-postgres` (PostgreSQL Database)
4. Set environment variables:
   - `OPENAI_API_KEY` (or `GEMINI_API_KEY`)
   - `ALLOWED_HOSTS`: `.onrender.com,localhost`
   - `CORS_ALLOWED_ORIGINS`: `https://your-frontend.vercel.app,http://localhost:3000`

### Method B: Manual Web Service Setup
1. **Build Command**:
   ```bash
   pip install -r requirements.txt && python manage.py collectstatic --no-input && python manage.py migrate && python manage.py seed_demo_data
   ```
2. **Start Command**:
   ```bash
   gunicorn discoveryos.wsgi:application --config gunicorn.conf.py
   ```
3. **Environment Variables**:
   ```env
   DEBUG=False
   SECRET_KEY=your-production-secret-key
   DATABASE_URL=postgres://user:password@host/dbname?sslmode=require
   CELERY_BROKER_URL=redis://your-redis-host:6379/0
   CELERY_RESULT_BACKEND=redis://your-redis-host:6379/0
   ALLOWED_HOSTS=.onrender.com,localhost
   CORS_ALLOWED_ORIGINS=https://discoveryos.vercel.app
   ```

---

## 5. Step 3: Deploy Frontend on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/new).
2. Import your GitHub repository and select the **`frontend`** root directory.
3. Configure Environment Variables:
   ```env
   NEXT_PUBLIC_API_URL=https://discoveryos-backend.onrender.com
   ```
4. Click **Deploy**. Vercel will build Next.js 14 and assign a live URL (e.g. `https://discoveryos.vercel.app`).

---

## 6. Step 4: Seed Database & Demo Credentials

Once the backend is deployed, the build step runs `python manage.py seed_demo_data` automatically.
You can also run it manually from the Render Shell or SSH console:

```bash
python manage.py seed_demo_data --clear
```

### Pre-Seeded Demonstration Accounts:
| Role | Username | Password | Organization / Title |
| :--- | :--- | :--- | :--- |
| **Admin & PI** | `varshitha` | `StrongPassword123!` | Stanford AI & Hydrology Lab |
| **Lead Scientist (Chinni)** | `chinni` | `DiscoveryOS2026!` | Broad Institute / MIT |
| **Associate Professor (Rajasekharan)** | `rajasekharan` | `DiscoveryOS2026!` | Max Planck Institute |

---

## 7. Step 5: Verification & Health Check Checklist

- [ ] **Backend Health**: Visit `https://discoveryos-backend.onrender.com/api/projects/` (returns 401 Unauthorized or 200 with JWT).
- [ ] **Static Assets**: Admin panel stylesheet loads at `/admin/` with WhiteNoise.
- [ ] **CORS Verification**: Frontend at `https://discoveryos.vercel.app` can log in without CORS blockage.
- [ ] **Celery Worker**: Check Render logs for `celery worker` processing knowledge collection tasks.
- [ ] **PDF Dossier Generation**: In the project detail workspace, clicking **Download Dossier (PDF)** compiles and downloads the executive report.
