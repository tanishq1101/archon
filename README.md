# Meridian

Plan work for coding agents, and check what they hand back.

Coding agents (Claude Code, Codex CLI, Cursor agents, Copilot's agent, Gemini CLI, Aider) are now strong at
executing a well-scoped task and weak at three things around it: knowing what "done" means, knowing what
other agents are touching, and proving their change is safe to merge. Meridian is the layer that handles
those three things. It does not run agents itself; it plans the work, hands each agent a precise brief, and
gates what comes back.

```
intent ──► spec ──► work graph ──► agents ──► review gate ──► merged
              ▲                                   │
              └──────── context vault ────────────┘
```

| Step | What Meridian produces |
| --- | --- |
| **Spec** | A mission spec with objective, non-goals, constraints, interfaces, risks and checkable acceptance criteria. Grounded on your Context Vault. |
| **Work graph** | A DAG of agent-sized units. Each unit has a brief, files in scope, acceptance checks, verify commands, a suggested agent, a risk level and a token estimate. Units are grouped into parallel waves and the critical path is highlighted. |
| **Dispatch** | Copy a unit's agent prompt, or export the whole mission as a markdown handoff that any agent can follow wave by wave. |
| **Review gate** | Paste a diff or agent output. The gate checks it against the unit's acceptance criteria and flags secrets, injection, debug output, missing tests and swallowed errors, then returns `PASS`, `NEEDS CHANGES` or `FAIL`. |
| **Autonomy policy** | Each mission's autonomy level decides what a verdict does to the unit (see below). |
| **Context vault** | ADRs, conventions, API contracts and runbooks. Retrieval grounds specs and answers with citations, and the vault compiles an `AGENTS.md` for your repo. |

### Autonomy policy

Every Review Gate verdict on a unit is run through `backend/policy.py`:

| Autonomy | On `PASS` | On `FAIL` / `NEEDS CHANGES` |
| --- | --- | --- |
| Supervised | Unit moves to **In Review**; an engineer approves the merge. | Back to **Active** with the findings. |
| Assisted | Low/medium risk merges (**Verified**); high/critical waits in **In Review**. | Back to **Active**. |
| Autonomous | Merges, except critical-risk or critical-path units, which wait in **In Review**. | Back to **Active**. |

The decision and its reason are stored on the unit (`review.policy`) and shown in the Review Gate and the
unit drawer. Units also record `started_at` and `completed_at`, so the drawer shows real cycle time.

---

## Stack

- **Frontend:** Vite 7, React 19, React Router 7, Tailwind CSS 3, Framer Motion, three.js with
  `@react-three/fiber` for the 3D hero, Radix dialogs, Clerk (`@clerk/react`). Type is
  Newsreader (display), Plus Jakarta Sans (UI) and JetBrains Mono, loaded from Google Fonts in `index.html`.
- **Backend:** FastAPI, SQLite (zero-config local persistence) or Supabase (Postgres with RLS), Clerk JWT
  verification (RS256 via JWKS), Google Gemini or OpenRouter for model calls with fallback models, slowapi rate limiting,
  structlog.

The 3D scene on the landing page shows the four steps: a spec is cut into units, agents work through
them in waves, a gate checks each wave and one unit goes back to be redone. The animation is a set of pure
functions of time (`components/three/timeline.js`), so each step can be jumped to, paused, or shown as a
still for people who prefer reduced motion. Browsers without WebGL 2 get a flat version. The console and
sign-in pages never download three.js.

Console pages show the last response for a path at once and refresh it in the background
(`lib/cache.js`, `hooks/useResource.js`). The cache is in memory and is emptied when the user changes.

---

## Run it locally in two minutes (no accounts needed)

With no Supabase, Clerk or model credentials, the backend persists everything locally in SQLite
(`backend/.data/meridian.db`) and runs a domain-aware deterministic engine, while the frontend opens
a local workspace session. The demo token is refused as soon as Clerk or Supabase is configured.

```bash
# Backend (from the repo root)
python -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn backend.server:app --port 8000 --reload

# Frontend (second terminal)
cd frontend
npm install
npm run dev          # http://localhost:5173, proxies /api to :8000
```

Or run both with `./scripts/start.sh`.

---

## Configuration

### Backend (`backend/.env`, see `backend/.env.example`)

| Variable | Purpose |
| --- | --- |
| `ENVIRONMENT` | `production` requires Supabase, Clerk and a model key, and disables demo tokens. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Postgres storage. Service-role key stays server-side. |
| `CLERK_JWKS_URL` | Verifies Clerk session tokens. |
| `GEMINI_API_KEY` | Google Gemini access, used first when set. `GOOGLE_API_KEY` also works. |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Default `gemini-flash-latest`, then pinned Flash models. |
| `OPENROUTER_API_KEY` | OpenRouter access, used if there is no Gemini key or Gemini fails. |
| `AI_MODEL` | OpenRouter primary model, default `google/gemini-2.5-flash`. |
| `AI_FALLBACK_MODELS` | Comma-separated models tried in order when the primary fails. |
| `DATA_BACKEND` | `supabase`, `sqlite`, or `memory`. Defaults to `sqlite` locally when Supabase is not configured. |
| `SQLITE_PATH` | Optional path to local SQLite file (default `backend/.data/meridian.db`). |
| `AI_PROVIDER` | Set to `mock` to force the local engine (dev only). Otherwise picked from the keys. |
| `CORS_ORIGINS` | Comma-separated extra origins. Localhost dev ports are allowed outside production. |

### Frontend (`frontend/.env`, see `frontend/.env.example`)

| Variable | Purpose |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Enables Clerk sign-in. Empty means local workspace mode. |
| `VITE_BACKEND_URL` | API origin. Empty means same origin. |

The legacy `REACT_APP_*` names are still read, so an existing deployment keeps working.

### Database (Production Supabase)

Run the three migrations in the Supabase SQL editor, in order:

1. `backend/migrations/001_enable_rls.sql` locks the tables to the service-role key.
2. `backend/migrations/002_archon_agents.sql` adds the `meta` jsonb column that stores unit keys,
   dependencies, files, acceptance checks, verify commands, agent routing and review verdicts.
3. `backend/migrations/003_community.sql` creates the tables for community posts, blueprints and groups.

Meridian preserves the existing Supabase table names so live data survives upgrades cleanly:

| Table | Holds |
| --- | --- |
| `ghostboard_projects` | Missions (`ai_blueprint` holds the spec) |
| `ghostboard_tasks` | Work units (`sprint` is the wave, `priority` the risk, `story_points` the complexity) |
| `ghostboard_memory_docs` | Context vault documents |
| `ghostboard_ai_queries` | Activity log |
| `meridian_community_*` | Community posts, blueprints and groups, one JSON document per row |

---

## API

All routes need `Authorization: Bearer <Clerk session token>`. Interactive docs live at `/api/docs`.

| Method | Path | Notes |
| --- | --- | --- |
| `GET` `POST` | `/api/missions` | List with progress, or create from intent. |
| `GET` `PUT` `DELETE` | `/api/missions/{id}` | Detail returns `{mission, units, critical_path, collisions}`. |
| `GET` | `/api/missions/{id}/handoff` | Markdown handoff for agents. |
| `POST` | `/api/missions/{id}/dispatch-wave` | Advance ready wave units to active and return a wave handoff. |
| `POST` | `/api/missions/{id}/duplicate` | Clone mission charter and reset unit statuses/timestamps. |
| `GET` `POST` | `/api/units` | `?mission_id=` filter. |
| `PATCH` `DELETE` | `/api/units/{id}` | Dependency edits that would create a cycle return `422`. |
| `GET` `POST` `PUT` `DELETE` | `/api/vault` | Context documents. |
| `POST` | `/api/vault/search` | Ranked retrieval. |
| `POST` | `/api/ai/spec` | SSE. Streams the mission spec and saves it. |
| `POST` | `/api/ai/decompose` | Builds the work graph from the spec. JSON, or SSE with `stream: true`, which names each unit as it is planned. |
| `POST` | `/api/ai/review` | SSE. Review gate verdict + autonomy policy transition. |
| `POST` | `/api/ai/ask` | SSE. Vault answer with citations. |
| `POST` | `/api/ai/context-file` | SSE. Compiles `AGENTS.md`. |
| `POST` | `/api/ai/refine` | SSE. Tightens a rough intent. |
| `GET` | `/api/stats` | Command center numbers and activity. |
| `GET` | `/api/health` | Liveness plus cached storage probe (`503` when degraded). |

---

## Tests and build

```bash
pytest backend/tests          # runs in-process with memory storage + SQLite persistence test
cd frontend && npm run build  # outputs frontend/dist
```

The backend serves `frontend/dist` when it exists, so `uvicorn backend.server:app` alone is enough for a
single-process deploy. On Vercel the frontend and backend run as two services (see `vercel.json`).

---

## Project layout

```
backend/
  server.py            app, security headers, middleware, static frontend
  config.py            env parsing and dev fallbacks (SQLite default locally)
  database.py          Supabase, SQLite, and in-memory tables behind one async API
  graph.py             cycle breaking, waves, critical path, collision detection
  policy.py            autonomy rules applied to review verdicts
  retrieval.py         BM25-style ranking for the vault
  ai_engine.py         Gemini and OpenRouter streaming with fallback, plus domain-aware local engine
  prompts.py           spec, decompose, review, ask and AGENTS.md prompts
  routers/             missions, units, vault, ai, stats, community
  migrations/          SQL to run in Supabase
  tests/
frontend/
  src/pages/           Landing, auth, legal, and the app pages
  src/components/      three/ (3D hero), landing/, mission/ (graph, board, drawer), layout/, common/
  src/lib/             api client, constants, graph layout, formatting
```
