# Backend — Sensor Dashboard API

FastAPI + Postgres + (later) LangGraph agent. See [DevPlan.md](../DevPlan.md) for the full phased plan; this is the runtime README.

## Prerequisites

- Python 3.11+
- Postgres 14+ running locally (the easiest path is Docker)

Spin up a local Postgres via Docker:

```bash
docker run --name sensor-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=sensor_dashboard -p 5432:5432 -d postgres:16
```

## First-time setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# or Git Bash / Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env       # then edit if your DB URL differs
alembic upgrade head        # creates all 7 tables
```

## Run the API

```bash
uvicorn app.main:app --reload --port 8000
```

- Health check: `GET http://localhost:8000/health` → `{"status": "ok"}`
- Interactive docs: `http://localhost:8000/docs` (only `/health` for now — CRUD lands in Phase 1)

## What's here right now (Phase 0)

- `app/config.py` — env-based settings
- `app/database.py` — SQLAlchemy engine + `get_db` dependency
- `app/models/*` — 7 ORM models (customers → factories → production_lines → machines → sensors → readings + upload_batches)
- `app/main.py` — FastAPI app + CORS + `/health`
- `alembic/` — migrations (initial migration `0001_initial_schema` creates the schema)

## Verify Phase 0

```bash
# 1. health check responds
curl http://localhost:8000/health

# 2. all 7 tables exist in postgres
docker exec -it sensor-pg psql -U postgres -d sensor_dashboard -c "\dt"
```

Expected tables: `customers`, `factories`, `production_lines`, `machines`, `sensors`, `readings`, `upload_batches`, plus `alembic_version`.
