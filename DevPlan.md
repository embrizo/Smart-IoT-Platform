# Dev Implementation Plan — Multi-Tenant Sensor Dashboard

> Companion to `ImplementationPlan.md` (the architecture doc). This file breaks the
> phased roadmap into **concrete, ordered dev tasks** with file paths, acceptance
> criteria, and reuse notes grounded in the current codebase.
>
> Current state: single-CSV client-side viewer — `src/context/DataContext.jsx`
> parses one CSV with PapaParse, 4 dashboard pages render from it, page switching
> is `useState` in `src/App.jsx` (no router). Target: Customer → Factory → Line →
> Machine → Sensor → Readings hierarchy backed by FastAPI + Postgres + LangGraph.
>
> Note: the repo is no longer connected to GitHub/Netlify. All run/deploy steps
> below assume local dev (or a self-chosen host later).

---

## Repo layout after this plan

```
Dashboard_Ai_Integrate/
  backend/            ← NEW (Phase 0)
  src/                ← existing frontend, refactored in place
  csv_data/           ← sample CSVs (used for seed + ingest tests)
```

Run dev with two terminals:

```bash
# terminal 1
cd backend && uvicorn app.main:app --reload --port 8000
# terminal 2
npm run dev            # Vite on 5173, VITE_API_BASE_URL=http://localhost:8000
```

---

## Phase 0 — Backend skeleton + DB (est. 1 day)

**Goal:** `GET /health` returns 200; Alembic migration creates all 7 tables.

| # | Task | Details |
|---|------|---------|
| 0.1 | Scaffold `backend/` | Layout from ImplementationPlan §4.1. `requirements.txt`: fastapi, uvicorn, sqlalchemy, alembic, psycopg[binary], pandas, pydantic-settings, langgraph, langchain-anthropic |
| 0.2 | `app/config.py` | pydantic-settings reading `.env`: `DATABASE_URL`, `ANTHROPIC_API_KEY`, `ALLOWED_ORIGINS` (default `http://localhost:5173`) |
| 0.3 | `app/database.py` | SQLAlchemy engine + `SessionLocal` + `get_db` dependency |
| 0.4 | ORM models | One file per table in `app/models/`: customers, factories, production_lines, machines, sensors, readings, upload_batches — exact columns per ImplementationPlan §5 (UUID PKs except `readings.id bigserial`; `ON DELETE CASCADE` down the chain; index `(sensor_id, ts)` on readings) |
| 0.5 | Alembic init + first migration | `alembic upgrade head` creates all tables on a local Postgres (docker `postgres:16` is fine) |
| 0.6 | `app/main.py` | FastAPI app, CORS middleware from config, `/health` route, router mounting stubs |

**Accept:** `curl localhost:8000/health` → `{"status":"ok"}`; `\dt` shows 7 tables.

---

## Phase 1 — CRUD API (est. 1–2 days)

**Goal:** full hierarchy CRUD + readings query, visible in `/docs`.

| # | Task | Details |
|---|------|---------|
| 1.1 | Pydantic schemas | `app/schemas/` — `XCreate` / `XUpdate` / `XOut` per entity. `SensorOut` includes `metric`, `unit`, `high_threshold`, `low_threshold` |
| 1.2 | Router template | Write `routers/customers.py` first as the pattern: `GET /customers`, `POST`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}`. Then clone for factories, lines, machines, sensors — each list endpoint filters by parent id (e.g. `GET /factories?customer_id=…`) |
| 1.3 | Readings query | `GET /sensors/{id}/readings?from=&to=&limit=` → ordered by `ts`. Add `GET /sensors/{id}/stats?from=&to=` returning min/max/avg/stddev/alert counts computed in SQL (this becomes an agent tool in Phase 6) |
| 1.4 | Auth placeholder | `deps.py`: `async def current_user(): return None` — injected into every router now so real auth is a one-file change later |
| 1.5 | Delete semantics | Hard delete + cascade (per plan §11). `DELETE` returns 204; deleting a customer wipes the whole subtree |

**Accept:** create customer→factory→line→machine→sensor via `/docs`, then delete the customer and verify the sensor is gone.

---

## Phase 2 — Frontend data layer (est. 1 day)

**Goal:** `src/services/` + hooks talk to the API; nothing visual changes yet.

| # | Task | Details |
|---|------|---------|
| 2.1 | `src/services/apiClient.js` | `fetch` wrapper: base URL from `import.meta.env.VITE_API_BASE_URL`, JSON handling, error normalization. Add `.env.development` with `VITE_API_BASE_URL=http://localhost:8000` |
| 2.2 | Entity services | `customers.js`, `factories.js`, `lines.js`, `machines.js`, `sensors.js`, `readings.js` — thin CRUD wrappers over apiClient |
| 2.3 | Hooks | `src/hooks/useEntityList.js` — one generic hook `(service, parentId)` → `{items, loading, error, create, update, remove, refresh}` used by all five levels. Plus `useReadings(sensorId, range)` |
| 2.4 | Port stats logic | Extract lines 85–118 of `src/context/DataContext.jsx` into `src/hooks/useSensorStats.js` — same computed shape (`avg/max/min/stdDev/alertCount/…`) so dashboard pages keep working unmodified. Input: readings array from the API instead of parsed CSV rows |

**Accept:** a throwaway test page lists customers from the dev DB; `useSensorStats` unit-matches today's stats for the same data.

---

## Phase 3 — Hierarchy UI + routing (est. 2–3 days) — core of the request

**Goal:** browse/add/rename/delete every level; breadcrumb navigation.

| # | Task | Details |
|---|------|---------|
| 3.1 | Router | Replace `useState` page-switch in `src/App.jsx` with `react-router-dom` routes per ImplementationPlan §6.1 (`/`, `/c/:customerId`, … `/s/:sensorId`) |
| 3.2 | `HierarchyList.jsx` | Generic card grid: takes `items`, `onOpen`, `onAdd`, `onEdit`, `onDelete`, `emptyLabel`. One component drives all five list pages |
| 3.3 | `EntityModal.jsx` | Generic add/edit form driven by a field config array (name/location/type/metric/unit/thresholds per level) |
| 3.4 | `ConfirmDialog.jsx` | Delete confirmation, warns about cascade ("this deletes N factories and everything under them") |
| 3.5 | `Breadcrumb.jsx` | `Customer › Factory › Line › Machine › Sensor` from route params (fetch names via services; simple in-memory cache) |
| 3.6 | List pages | `CustomersPage / FactoriesPage / LinesPage / MachinesPage / SensorsPage` — each ≈20 lines: `useEntityList` + `HierarchyList` + `EntityModal` |
| 3.7 | Navbar adaptation | `src/components/Navbar.jsx` keeps theme toggle + branding; page tabs only render inside the sensor dashboard |

**Accept:** create LG → Rayong Plant → Line 1 → Air Washer → Temp Sensor entirely in the UI; refresh keeps state (it's in the DB); delete cascades with confirmation.

---

## Phase 4 — Sensor dashboard on API data (est. 1–2 days)

**Goal:** existing 4 views work per-sensor, fed by the API.

| # | Task | Details |
|---|------|---------|
| 4.1 | `SensorDashboard.jsx` | Route `/…/s/:sensorId` — fetches readings + sensor config, provides them via a slim context (replaces `DataProvider`), renders tab nav + the 4 existing pages |
| 4.2 | Rewire pages | `OverviewPage / AnalysisPage / HeatmapPage / AlertsPage` switch from `useData()` to the new context + `useSensorStats`. Row shape is preserved (`temp/high/low/status/timestamp/…` — map API `value`→`temp`, sensor thresholds→`high`/`low`) so chart code stays untouched |
| 4.3 | Date-range picker | Readings query needs `from/to`; default = full range of data (backend returns min/max ts in sensor stats) |
| 4.4 | Delete `DataContext.jsx` | After 4.2, the old provider and `UploadPage`'s global-CSV flow are dead code |

**Accept:** two sensors with different data show different dashboards; charts identical to today's rendering for equivalent data.

---

## Phase 5 — CSV ingest (est. 1 day)

**Goal:** upload a CSV on a sensor page → rows land in Postgres.

| # | Task | Details |
|---|------|---------|
| 5.1 | `routers/ingest.py` | `POST /sensors/{id}/upload` (multipart). pandas parse; port the normalization from `DataContext.jsx` lines 26–58: strip quoted headers, strip `="NORMAL"` artifacts, case-insensitive `TimeStamp/Temperature` columns, tolerant timestamp parsing |
| 5.2 | Status derivation | Compute `status` per row from the **sensor's** thresholds (not the CSV's High/Low columns — those are ignored on ingest, per plan §5 notes) |
| 5.3 | Batch tracking | Create `upload_batches` row first; bulk-insert readings with `batch_id` (use `COPY` or `executemany` — files are ~10k rows). `DELETE /batches/{id}` removes a bad import |
| 5.4 | Frontend | Adapt `src/components/CSVUploader.jsx` to POST the file instead of parsing locally; show row-count result; refresh readings after upload |
| 5.5 | Seed script | `backend/scripts/seed_demo.py`: creates DEMO customer → factory → line → machine → 2 sensors and ingests the two `csv_data/TUAIRWASHER_*.csv` files end-to-end |

**Accept:** run seed script → open the UI → both Supply Fan sensors show full dashboards; re-upload of the same file creates a second batch (dedupe is out of scope for now).

---

## Phase 6 — AI assistant (est. 2–3 days)

**Goal:** `POST /assistant` answers questions about the data; chat panel in the UI.

| # | Task | Details |
|---|------|---------|
| 6.1 | Tools | `app/agent/tools.py` — read-only `@tool` functions wrapping Phase 1 queries: `query_readings`, `get_stats`, `list_alerts`, `list_hierarchy`. No write tools |
| 6.2 | Graph | `app/agent/graph.py` — hand-rolled ReAct loop on LangGraph's core `StateGraph` (not the `create_react_agent`/`create_agent` prebuilt helpers — those had a broken cross-package dependency at time of writing). `app/agent/llm.py`: `gemini-3.1-flash-lite` via `langchain-google-genai`. Key from config, server-side only |
| 6.3 | Endpoint | `routers/assistant.py` — `POST /assistant {question, scope:{sensorId?|machineId?|…}}`. Scope is injected into the system prompt so the agent queries the right subtree. Start with plain JSON response; SSE streaming as a stretch |
| 6.4 | UI | `src/components/AssistantPanel.jsx` — collapsible chat docked on sensor/list pages; `src/services/assistant.js` posts question + current route scope; render markdown answers |
| 6.5 | Guardrails | Max tool iterations (e.g. 8); cap readings returned to the model (aggregate, don't dump 10k rows); log tool calls for debugging |

**Accept:** on a seeded sensor, "which day had the most HIGH alerts?" returns a correct, data-grounded answer.

---

## Phase 7 — Polish (est. 1 day)

- Loading skeletons on list pages and dashboard; empty states with "+ Add" CTA.
- Error toasts from `apiClient` failures (single toast component).
- 404 route + "sensor not found" handling.
- Restore `.gitignore` (node_modules, dist, .env, `__pycache__/`, `*.local`) — it was
  deleted along with the Netlify config and `dist/`+`node_modules/` are currently
  untracked-but-visible.
- `README.md` rewrite: run instructions for both halves.

---

## Later (unchanged from ImplementationPlan §10)

- **Phase 8 — live feed:** WebSocket route filtered by `sensor_id`; same `readings` table.
- **Phase 9 — auth:** replace `deps.current_user` placeholder; scope customers per account.

---

## Sequencing & parallelism

```
Phase 0 ─→ Phase 1 ─→ Phase 2 ─→ Phase 3 ─→ Phase 4 ─→ Phase 5 ─→ Phase 6 ─→ Phase 7
                          └─ Phase 3 UI shells (3.2–3.5) can start against mock
                             services before Phase 1 finishes
```

Total rough estimate: **9–13 dev-days** for Phases 0–7.

## Key risks

1. **Readings volume** — bulk insert must not go row-by-row through the ORM (use Core `insert().values(...)` batched or `COPY`). The `(sensor_id, ts)` index covers dashboard queries.
2. **Chart-data shape drift** — Phase 4.2 hinges on preserving today's row shape; do it as a pure mapping function with a quick unit test against a sample CSV.
3. **Agent cost/latency** — cap tool output size early (6.5) or a "summarize this week" question can blow the context window.
4. **Timestamp normalization** — sample CSVs use `YYYY-MM-DD HH:MM:SS` (naive, local). Decide on ingest: store as UTC assuming Asia/Bangkok, or store naive — pick one in Phase 5.1 and document it.
