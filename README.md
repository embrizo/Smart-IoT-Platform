# Smart IoT Platform

Multi-tenant HVAC / sensor monitoring dashboard with AI-assisted data analysis.

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Recharts, react-router-dom v7 |
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL |
| AI | Google Gemini (`gemini-3.1-flash-lite`) via LangChain + LangGraph |

## Prerequisites

- Node.js 18+
- Python 3.11+
- PostgreSQL 16+

## Setup

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` (see `.env.example` for the template):

```
DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/sensor_dashboard
GOOGLE_API_KEY=your-gemini-api-key
ALLOWED_ORIGINS=http://localhost:5173
```

Run migrations and seed demo data:

```bash
alembic upgrade head
python scripts/seed_demo.py
```

Start the server:

```bash
uvicorn app.main:app --port 8006 --app-dir .
```

> **Do not use `--reload` on Windows** — there is a known race condition with
> WatchFiles where old code keeps serving despite reload logs claiming success.
> Kill and restart manually after code changes.

### Frontend

```bash
# From project root
npm install
npm run dev
```

Opens at **http://localhost:5173**.

If the backend runs on a port other than 8000, set `VITE_API_BASE_URL` in
`.env.development`:

```
VITE_API_BASE_URL=http://localhost:8006
```

## Data Hierarchy

```
Customer → Factory → Production Line → Machine → Sensor → Readings
```

Each level supports full CRUD. Deleting a parent cascades to all children.

## CSV Ingest

Upload CSV files on any sensor's dashboard page. Expected columns: **TimeStamp**,
**Temperature**.

- Timestamps are treated as **Asia/Bangkok** local time, converted to UTC on ingest.
- Status (NORMAL / HIGH / LOW) is computed from the sensor's own thresholds, not
  from columns in the CSV.

## AI Assistant

A floating chat panel (bottom-right corner) connects to Google Gemini. It can
query readings, stats, alerts, and hierarchy data scoped to the current page.

Requires `GOOGLE_API_KEY` in `backend/.env`.

## Project Structure

```
Dashboard_Ai_Integrate/
├── backend/
│   ├── app/
│   │   ├── agent/          # AI assistant (LangGraph + Gemini)
│   │   ├── models/         # SQLAlchemy ORM models (7 tables)
│   │   ├── routers/        # FastAPI route handlers
│   │   ├── schemas/        # Pydantic request / response models
│   │   ├── config.py       # Settings loaded from .env
│   │   ├── database.py     # Engine + session factory
│   │   └── main.py         # FastAPI app entry point
│   ├── alembic/            # Database migrations
│   ├── scripts/            # seed_demo.py
│   └── requirements.txt
├── src/
│   ├── components/         # Shared UI (HierarchyList, EntityModal, …)
│   ├── context/            # React contexts (SensorData, Toast)
│   ├── hooks/              # Custom hooks (useEntityList, useReadings, …)
│   ├── lib/                # Utilities (bangkokTime, entityFields, sensorStats)
│   ├── pages/              # Route pages (Customers … Sensors + Dashboard)
│   ├── services/           # API client + entity services
│   └── App.jsx             # Router + layout shell
├── csv_data/               # Sample CSV files for seeding
├── Claude_HANDOFF.md       # Claude agent handoff documentation
├── Antigravity_HANDOFF.md  # Antigravity agent handoff documentation
└── DevPlan.md              # Phased development plan (0–9)
```

## Known Issues (Windows)

- **Zombie sockets**: After killing uvicorn, the port may remain bound by a
  ghost PID. Use a different port or wait a few seconds before retrying.
- **pip `WinError 5`**: If `pip install` fails with "Access denied", kill any
  running Python / uvicorn processes and delete corrupted `~`-prefixed
  directories (e.g. `~ydantic_core`) from `site-packages/`.
