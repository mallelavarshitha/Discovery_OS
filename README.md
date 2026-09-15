# Discovery_OS

**Discovery_OS** is a full-stack platform for scientific discovery, literature & patent analysis, and workflow orchestration.

---

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Django 5, Django REST Framework (DRF), `django-cors-headers`, `django-environ`
- **Database**: PostgreSQL (configured via `DATABASE_URL` in `.env`)
- **Async Processing**: Celery with Redis broker

---

## Project Structure

```
Discovery_OS/
├── frontend/             # Next.js 14 Web Application (:3000)
│   ├── src/app/          # App Router pages and components
│   ├── .env.example      # Frontend environment template
│   └── package.json      # Node.js dependencies
├── backend/              # Django REST Framework Backend (:8000)
│   ├── discoveryos/      # Project settings, URL routing, Celery config
│   ├── accounts/         # User auth & researcher profiles
│   ├── projects/         # Project workflows & stage transitions
│   ├── knowledge/        # Literature & patent collection
│   ├── requirements.txt  # Python dependencies
│   └── .env.example      # Backend environment template
├── docs/                 # Architecture notes & specifications
│   └── architecture.md
└── README.md
```

---

## Getting Started Locally

### Prerequisites

- **Node.js** (v18+ or v20+) and **npm**
- **Python** (3.11, 3.12, or 3.13)
- **PostgreSQL** (running locally or in Docker)
- **Redis** (optional in Phase 0, required when running Celery worker)

---

### 1. Backend Setup

1. **Navigate to the backend folder**:
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment**:
   - **Windows (PowerShell)**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up Environment Variables**:
   Copy the example file to `.env`:
   - **Windows**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - **macOS / Linux**:
     ```bash
     cp .env.example .env
     ```
   Update `DATABASE_URL` in `.env` to match your PostgreSQL instance (e.g. `postgres://postgres:password@localhost:5432/discovery_os`).

5. **Run Migrations & Start Server**:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py runserver 8000
   ```
   The backend API will be available at `http://localhost:8000/`.
   - Health Check: `http://localhost:8000/api/health/`
   - Admin Panel: `http://localhost:8000/admin/`

---

### 2. Frontend Setup

1. **Navigate to the frontend folder**:
   ```bash
   cd frontend
   ```

2. **Install Node dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env.local

   # macOS / Linux
   cp .env.example .env.local
   ```

4. **Start Next.js Development Server**:
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:3000/`.

---

### 3. Celery & Redis Setup (Background Tasks)

Discovery_OS includes a pre-configured `celery.py` in `backend/discoveryos/`.

1. **Start Redis Server**:
   - **Docker**:
     ```bash
     docker run -d -p 6379:6379 --name discovery-redis redis:alpine
     ```
   - **Local service**: Start your local Redis daemon on port 6379.

2. **Start Celery Worker**:
   Inside the `backend/` directory with your virtual environment activated:
   ```bash
   celery -A discoveryos worker --loglevel=info
   ```

> [!NOTE]
> **Development Simplification**: If you choose not to run Redis/Celery during local UI or API development in early phases, you can execute tasks synchronously or use Python's built-in `threading.Thread` for lightweight background tasks. Celery configuration is pre-wired and ready for when asynchronous queuing is needed.

---

## API Endpoints Overview

| Endpoint | Method | App | Description |
| :--- | :--- | :--- | :--- |
| `/api/health/` | `GET` | Core | Backend health check status |
| `/api/accounts/me/` | `GET` | `accounts` | Current user profile |
| `/api/projects/projects/` | `GET`, `POST` | `projects` | List and create research projects |
| `/api/projects/stages/` | `GET`, `POST` | `projects` | List and manage workflow stages |
| `/api/knowledge/items/` | `GET`, `POST` | `knowledge` | Catalog and query papers/patents |
| `/admin/` | `GET` | Admin | Django admin dashboard |

---

## Verification

1. Start Django on `http://localhost:8000`
2. Start Next.js on `http://localhost:3000`
3. Visit `http://localhost:3000` to verify that the status card displays **"Backend connected"**.
