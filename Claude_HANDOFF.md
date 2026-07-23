# Claude Handoff — Multi-Tenant Sensor Dashboard

> Written 2026-07-23. Read this before touching anything — it'll save you from re-discovering
> three environment landmines the hard way. See also [ImplementationPlan.md](ImplementationPlan.md)
> (architecture/decisions) and [DevPlan.md](DevPlan.md) (phased task breakdown, all 6 phases done).
>
> **Also see [Antigravity_HANDOFF.md](Antigravity_HANDOFF.md)** — a separate agent (Google
> Antigravity) worked on this same codebase and rebranded the app: "Sensor Dashboard" / "DEMO
> Temperature Dashboard" → **"Smart IoT Platform"**, `Thermometer` icon → `Cpu` icon (Navbar,
> favicon, OverviewPage/AnalysisPage eyebrows), FastAPI title → `"Smart IoT Platform API"`, and
> added `SYSTEM_ARCHITECTURE.md` (a client-facing requirement-gathering doc). Read that file for
> details — the architecture, decisions, and instructions in *this* doc are otherwise unaffected
> by that work, it's cosmetic/branding only.
>
> **This file is a running log.** Whenever Claude does further work in this repo, a dated entry
> gets appended to the [Session Log](#session-log) at the bottom — check there for the most
> recent state before assuming this doc's main body is fully up to date.

## What this is

A React + Vite frontend and FastAPI + Postgres backend for a multi-tenant HVAC/sensor
dashboard: **Customer → Factory → Production Line → Machine → Sensor → Readings**, with CSV
ingest per sensor and an AI assistant (Gemini + LangGraph) that can query the data and answer
questions. Originally a single-CSV client-side viewer; that's been fully replaced.

**Status: Phases 0–6 of DevPlan.md are done and verified.** Phase 7 (polish) and the "Later"
phases (live feed, auth) are not started. Everything below Phase 6 is real, tested, working code
— not a plan.

**⚠️ Nothing from Phases 0–6 has been committed to git yet.** `git status` shows dozens of new/
modified files, all working-tree only. Check with the user before committing — they may want to
review first, or may want it split into multiple commits per phase.

---

## Run it locally

Two servers, two terminals.

### Backend

```bash
cd backend
.venv\Scripts\Activate.ps1        # venv already exists and is fully set up
uvicorn app.main:app --port 8006 --app-dir .
```

- **Do not use `--reload`.** It has a real race condition in this environment — the reloader
  logs "Reloading..." and appears to restart, but the old worker process sometimes keeps serving
  requests with stale code indefinitely. This cost real debugging time in Phase 6 (fixed code
  that measurably worked in a standalone script kept failing through the running server). If you
  edit backend code, **kill the process and start a fresh one** rather than trusting reload.
- Health check: `curl http://localhost:8006/health` → `{"status":"ok"}`
- Docs: `http://localhost:8006/docs`

### Frontend

```bash
npm run dev   # Vite, port 5173
```

`.env.development` has `VITE_API_BASE_URL=http://localhost:8006` — **this is only read at Vite
startup**. If you change the backend port, edit this file *and* restart Vite (stop/start the dev
server, a page refresh isn't enough).

### Windows zombie-socket gotcha

Killing a uvicorn process by finding its PID via `Get-NetTCPConnection -LocalPort <port>` and
`Stop-Process` frequently leaves the port in a state where `Get-NetTCPConnection` still shows it
`Listen`-ing on a PID that no longer exists, and new processes either fail to bind or (worse)
silently coexist without actually serving traffic. This happened repeatedly across phases —
backend moved 8002→8003→8004→8005→**8006** chasing this. **If a running server stops responding
to new requests after a restart, don't fight the port — just pick the next number, update
`.env.development`, and restart Vite.** Don't spend time trying to force-free a stuck Windows
port; it's not worth it here.

### If pip install fails with `WinError 5: Access is denied`

Two causes, both hit during this build:
1. A running Python process (usually the venv's uvicorn) has the `.pyd` file open — stop it first.
2. A previous failed install left a corrupted `~`-prefixed directory in
   `backend/.venv/Lib/site-packages/` (e.g. `~ydantic_core`, `~ebsockets` — the first letter got
   eaten mid-rename). Delete those directories, then retry the install.

---

## Database

Postgres running locally (installed during Phase 0, not Docker). DB name `sensor_dashboard`,
credentials in `backend/.env` (`DATABASE_URL`) — **do not cat this file**, it contains the real
DB password in plaintext; use `python -c "from app.config import get_settings; ..."` to check
things without printing secrets.

Migrations: `alembic upgrade head` from `backend/` (one migration exists,
`0001_initial_schema`, creates all 7 tables).

**Seeded data already in the DB** (from `backend/scripts/seed_demo.py`, real CSV data from
`csv_data/`):
- Customer `DEMO_TENANT` (`c744780c-09a4-4569-86d8-e49fad7ff75c`) → Rayong Plant → Line 1 → Air
  Washer → two sensors: **Supply Fan K Temperature** (4826 readings, 3 LOW alerts) and **Supply
  Fan L Temperature** (1440 readings, 0 alerts).
- Customer `TTC` — created ad hoc during earlier UI testing, essentially empty, safe to ignore
  or delete.

Re-run `python scripts/seed_demo.py` from `backend/` any time to reset `DEMO_TENANT` back to
this known-good state (it's idempotent — deletes and recreates that customer).

---

## Key decisions (also in memory, but repeated here for a fresh agent)

1. **Timezone: Asia/Bangkok.** CSV timestamps are naive local Thai time. Ingest converts to UTC
   explicitly via `pandas: .dt.tz_localize('Asia/Bangkok').tz_convert('UTC')` (see
   `backend/app/routers/ingest.py`). Display always formats back to Bangkok via
   `src/lib/bangkokTime.js` helpers — never use bare `.toLocaleString()` on a reading timestamp
   without passing `timeZone: 'Asia/Bangkok'`, or output will silently follow the browser's local
   timezone instead of matching the source data.
2. **LLM is Gemini, not Claude.** Originally planned as Claude/Anthropic (see git history /
   ImplementationPlan.md's original wording if you look at old commits), switched mid-Phase-6 to
   **`gemini-3.1-flash-lite`** via `langchain-google-genai`. `GOOGLE_API_KEY` in `backend/.env`.
3. **No prebuilt LangGraph agent helper.** `langgraph.prebuilt.create_react_agent` and
   `langchain.agents.create_agent` are both broken as of the versions available right now
   (`langchain` 1.3.14 imports `ToolCallTransformer` from `langgraph-prebuilt`, which isn't in the
   published `langgraph-prebuilt` 1.1.0). `backend/app/agent/graph.py` hand-rolls the ReAct loop
   on `langgraph.graph.StateGraph` directly instead — stable, core API, not the flaky convenience
   wrapper. If a future package update fixes this upstream, it'd be reasonable to simplify back to
   the prebuilt helper, but there's no urgency.
4. **Gemini returns structured content blocks**, not a plain string —
   `[{'type': 'text', 'text': '...', 'extras': {...}}]`. `_extract_text()` in `graph.py` handles
   this. If you see a Pydantic `ValidationError: Input should be a valid string` from
   `AssistantResponse`, this is almost certainly what broke.
5. **Code comments must be in Thai** for this project (user's standing instruction, saved in
   auto-memory). Applies to all languages — Python, JS/JSX, SQL. Docs (`.md` files) stay in
   English.
6. **CSV ingest ignores the CSV's own High/Low/Status columns.** Thresholds are per-sensor config
   in the DB, not per-row from the file. This is intentional (ImplementationPlan.md §5) — don't
   "fix" it back to reading the file's threshold columns.

---

## Architecture map

```
backend/
  app/
    main.py              # FastAPI app, CORS, router mounting
    config.py             # env settings (DATABASE_URL, GOOGLE_API_KEY, ALLOWED_ORIGINS)
    database.py           # SQLAlchemy engine + get_db dependency
    deps.py                # DbSession/CurrentUser type aliases (auth is a no-op placeholder)
    models/                # 7 ORM models — customers→factories→lines→machines→sensors→readings
                            #   + upload_batches
    schemas/                # Pydantic request/response models, one file per resource
    routers/
      customers/factories/lines/machines/sensors.py   # CRUD, identical pattern x5
      readings.py           # GET readings + stats (query params: from/to/limit)
      ingest.py              # POST upload (CSV parse+insert), DELETE batch
      assistant.py            # POST /assistant — the AI chat endpoint
    agent/
      tools.py                # 4 read-only LangChain tools (own DB session each)
      llm.py                   # Gemini client, lazy-constructed (no crash if key missing)
      graph.py                  # hand-rolled ReAct loop, see decision #3 above
  alembic/                       # one migration, 0001_initial_schema
  scripts/seed_demo.py            # loads real CSV data for local testing (see Database section)

src/
  services/               # thin fetch wrappers per resource + apiClient.js (base fetch + errors)
  hooks/                    # useEntityList (generic CRUD hook, all 5 hierarchy levels),
                              # useReadings, useSensorStats
  lib/
    sensorStats.js           # pure stats function, ported from the old CSV-parsing logic
    bangkokTime.js            # timezone-safe date formatting (see decision #1)
    entityFields.js            # field configs for EntityModal, one array per entity type
  context/SensorDataContext.jsx # fetches + maps readings for one sensor (replaces old DataContext)
  components/
    HierarchyList / EntityModal / ConfirmDialog / Breadcrumb / BackButton   # generic, used by all
                                                                              # 5 hierarchy pages
    CSVUploader.jsx             # POSTs to /sensors/{id}/upload (rebuilt in Phase 5 — no longer
                                  # parses CSV client-side)
    AssistantPanel.jsx           # floating chat, scope auto-derived from route params
  pages/
    Customers/Factories/Lines/Machines/SensorsPage.jsx   # one per hierarchy level, ~60 lines each
    SensorDashboardPage.jsx        # tabs (Overview/Analysis/Heatmap/Alerts) + upload + provider
    Overview/Analysis/Heatmap/AlertsPage.jsx   # original dashboard views, reused almost verbatim
                                                  # — now fed by SensorDataContext instead of CSV
  App.jsx                          # react-router-dom routes + <AssistantPanel /> mounted globally
```

---

## What's NOT done (Phase 7+)

From DevPlan.md, still open:
- **Phase 7 — Polish**: loading skeletons, error toasts (currently just inline error text),
  404 page, README rewrite with run instructions for both halves.
- **Later — Live feed**: WebSocket ingestion, no schema change needed.
- **Later — Auth**: `app/deps.py`'s `current_user()` is a hardcoded `None` placeholder wired into
  every router already — swapping in real auth is a small, contained change.

Also not built: pagination on any list (fine at current data volumes), a UI for restoring a
deleted batch (the `DELETE /batches/{id}` endpoint exists and works, just no frontend button for
it), rate limiting on the assistant endpoint.

---

## Quick sanity check for a new agent

```bash
# 1. backend up?
curl http://localhost:8006/health

# 2. real data present?
curl http://localhost:8006/customers

# 3. assistant working? (needs GOOGLE_API_KEY set)
curl -X POST http://localhost:8006/assistant -H "Content-Type: application/json" \
  -d '{"question":"how many customers are there?","scope":{}}'
```

If all three return sensible output, the environment is in the same state this handoff describes.

---

## Session Log

Chronological, most recent entry last. Each entry is what Claude did in one user-facing turn.

### 2026-07-23 — Phases 0–6 (initial build)
Built the entire multi-tenant hierarchy (FastAPI + Postgres backend, React hierarchy UI, CSV
ingest, AI assistant) from the DevPlan.md task list. Covered in full by the main body of this
document above — see especially the "Key decisions" section for the non-obvious parts (timezone
handling, the Gemini switch, the hand-rolled LangGraph loop).

### 2026-07-23 — Back navigation
Added a "Back" button (`src/components/BackButton.jsx`) to all 6 hierarchy pages
(Customers/Factories/Lines/Machines/Sensors/SensorDashboard), placed next to the breadcrumb. It
navigates up exactly one hierarchy level based on route params (not browser history — works the
same regardless of how the user arrived at a page), and self-hides on the top-level Customers
page. Verified by clicking through the full chain Sensor Dashboard → Sensors → Machines → Lines →
Factories → Customers in the browser, confirming each `href` pointed one level up and the button
disappeared at the top.

### 2026-07-23 — Handoff doc rename + this log
Renamed `Handoff.md` → `Claude_HANDOFF.md` (the user asked for "Cluade_HANDOFF.md" — read as a
typo for "Claude", correcting to match the parallel `Antigravity_HANDOFF.md` naming convention;
flagged this choice to the user rather than silently guessing). Read `Antigravity_HANDOFF.md`
first per instruction and added a cross-reference note at the top of this file summarizing what
that agent changed (rebranding to "Smart IoT Platform", `Cpu` icon, `SYSTEM_ARCHITECTURE.md`).
Added this Session Log section, which will be appended to (not rewritten) after future work in
this repo.

### 2026-07-23 — Phase 7: Polish
Five tasks completed:

1. **Loading skeletons** — replaced "Loading…" text in `HierarchyList` with animated skeleton card
   placeholders (4 glass-cards with shimmer). Dashboard loading state (`SensorDashboardPage`) now
   shows skeleton tab bar + KPI grid + chart area instead of plain text. Fixed `.skeleton` CSS to
   use theme-aware variables (`--color-skeleton`, `--color-skeleton-shimmer`) so the shimmer renders
   correctly in both light and dark modes.

2. **Empty states with CTA** — the empty-state card in `HierarchyList` now includes a prominent
   "+ Add" button (same label as the top-right button) so new users have an obvious call to action.

3. **Error toasts** — new `ToastContext` (`src/context/ToastContext.jsx`) provides `addToast()`
   globally. Wired into `apiClient.js` via a `setErrorHandler` callback (bridge in `App.jsx`).
   Any API error auto-shows a toast at the top-right corner that auto-dismisses after 5 seconds.
   Inline error displays in `EntityModal` and `ConfirmDialog` remain as-is for local context.

4. **404 handling** — new `NotFoundPage` (`src/pages/NotFoundPage.jsx`) with a "Back to Home"
   link, replaces the old catch-all route that silently rendered `CustomersPage`. Sensor-specific
   404: `SensorDashboardPage` now detects `error.status === 404` and renders a "Sensor Not Found"
   card with explanation + home link, instead of a generic red error message.

5. **`.gitignore` + README** — added `*.local` to `.gitignore`. Rewrote `README.md` from the Vite
   boilerplate to proper project docs: tech stack, prerequisites, setup instructions for both
   backend and frontend, data hierarchy, CSV ingest, AI assistant, project structure, and Windows
   known issues.

Files created: `src/context/ToastContext.jsx`, `src/pages/NotFoundPage.jsx`.
Files edited: `src/services/apiClient.js`, `src/components/HierarchyList.jsx`,
`src/pages/SensorDashboardPage.jsx`, `src/App.jsx`, `src/main.jsx`, `src/index.css`,
`.gitignore`, `README.md`.
