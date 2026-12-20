# Archon

Mission control for AI coding agents.

Coding agents (Claude Code, Codex CLI, Cursor agents, Copilot's agent, Gemini CLI, Aider) are now good at
executing a well-scoped task and bad at three things around it: knowing what "done" means, knowing what the
other agents are touching, and proving their change is safe to merge. Archon is the layer that handles those
three things. It does not run agents itself; it plans the work, hands each agent a precise brief, and gates
what comes back.

```
intent ──► spec ──► work graph ──► agents ──► review gate ──► merged
              ▲                                   │
              └──────── context vault ────────────┘
```

| Step | What Archon produces |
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
  `@react-three/fiber` / `drei` for the 3D hero, Radix dialogs, Clerk (`@clerk/react`). Type is
  Newsreader (display), Plus Jakarta Sans (UI) and JetBrains Mono, loaded from Google Fonts in `index.html`.
- **Backend:** FastAPI, Postgres on Neon (psycopg), Clerk JWT verification (RS256 via JWKS), OpenRouter for model
  calls with fallback models, slowapi rate limiting, structlog.

The 3D scene (an isometric model of a work graph executing, with a review gate at the end) is lazy
loaded on the landing page only. The console and sign-in pages never download three.js.

Visual language: warm alabaster surfaces, a deep forest rail, and one brushed-bronze signal colour for
anything live or on the critical path. Units are drawn as strips with a status bar on the left edge.

---

## Run it locally in two minutes (no accounts needed)

With no database, Clerk or OpenRouter credentials, the backend falls back to in-memory storage and a
deterministic mock model, and the frontend signs you in as a local demo operator. This only works outside
production.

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

Mock mode is useful for UI work and tests. It always produces the same 9-unit plan and a heuristic review, so
do not judge output quality from it.

---

## Configuration

### Backend (`backend/.env`, see `backend/.env.example`)

| Variable | Purpose |
| --- | --- |
| `ENVIRONMENT` | `production` disables demo tokens and requires every credential below. |
| `DATABASE_URL` | Postgres connection string (Neon's pooled URL). Server-side only. |
| `CLERK_JWKS_URL` | Verifies Clerk session tokens. |
| `OPENROUTER_API_KEY` | Model access. |
| `AI_MODEL` | Primary model, default `google/gemini-2.5-flash`. |
| `AI_FALLBACK_MODELS` | Comma-separated models tried in order when the primary fails. |
| `DATA_BACKEND` | `postgres` or `memory`. Defaults to `memory` when `DATABASE_URL` is not set (dev only). |
| `AI_PROVIDER` | `openrouter` or `mock`. Defaults to `mock` when no OpenRouter key is set (dev only). |
| `CORS_ORIGINS` | Comma-separated extra origins. Localhost dev ports are allowed outside production. |

### Frontend (`frontend/.env`, see `frontend/.env.example`)

| Variable | Purpose |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Enables Clerk sign-in. Empty means demo mode. |
| `VITE_BACKEND_URL` | API origin. Empty means same origin. |

The legacy `REACT_APP_*` names are still read, so an existing deployment keeps working.

### Database

Archon runs on any Postgres 14+; production uses Neon. Set `DATABASE_URL` and deploy: the backend runs
`backend/db/schema.sql` on first use (every statement is `IF NOT EXISTS`), so a fresh database needs no
manual step.

| Table | Holds |
| --- | --- |
| `missions` | Missions (`ai_blueprint` holds the spec, `meta` the settings) |
| `units` | Work units (`sprint` is the wave, `priority` the risk, `story_points` the complexity, `meta` keys, dependencies, files, checks, agent and review verdict) |
| `vault_docs` | Context vault documents |
| `activity` | Activity log |
| `community_posts`, `community_comments`, `community_blueprints` | What people add to the Community Hub |
| `community_reactions` | Likes, bookmarks, stars, forks and group joins |

The starter Community Hub content lives in `backend/routers/community.py`; only what people add is stored.

To move data from the old Supabase tables, export them to JSON and run
`python scripts/supabase_export_to_sql.py export.json > import.sql`, then run `import.sql` in Neon's SQL editor.

---

## API

All routes need `Authorization: Bearer <Clerk session token>`. Interactive docs live at `/api/docs`.

| Method | Path | Notes |
| --- | --- | --- |
| `GET` `POST` | `/api/missions` | List with progress, or create from intent. |
| `GET` `PUT` `DELETE` | `/api/missions/{id}` | Detail returns `{mission, units, critical_path}`. |
| `GET` | `/api/missions/{id}/handoff` | Markdown handoff for agents. |
| `GET` `POST` | `/api/units` | `?mission_id=` filter. |
| `PATCH` `DELETE` | `/api/units/{id}` | Dependency edits that would create a cycle return `422`. |
| `GET` `POST` `PUT` `DELETE` | `/api/vault` | Context documents. |
| `POST` | `/api/vault/search` | Ranked retrieval. |
| `POST` | `/api/ai/spec` | SSE. Streams the mission spec and saves it. |
| `POST` | `/api/ai/decompose` | JSON. Builds the work graph from the spec. |
| `POST` | `/api/ai/review` | SSE. Review gate verdict. |
| `POST` | `/api/ai/ask` | SSE. Vault answer with citations. |
| `POST` | `/api/ai/context-file` | SSE. Compiles `AGENTS.md`. |
| `POST` | `/api/ai/refine` | SSE. Tightens a rough intent. |
| `GET` | `/api/stats` | Command center numbers and activity. |
| `GET` | `/api/health` | Liveness plus a cached storage probe. `503` with `status: DEGRADED` when the database is unreachable. |

---

## Tests and build

```bash
pytest backend/tests          # runs in-process with memory storage and the mock model
cd frontend && npm run build  # outputs frontend/dist
```

The backend serves `frontend/dist` when it exists, so `uvicorn backend.server:app` alone is enough for a
single-process deploy. On Vercel the frontend and backend run as two services (see `vercel.json`).

---

## Project layout

```
backend/
  server.py            app, middleware, static frontend
  config.py            env parsing and dev fallbacks
  database.py          Postgres and in-memory tables behind one async API
  db/schema.sql        tables, created on first use
  graph.py             cycle breaking, waves, critical path
  policy.py            autonomy rules applied to review verdicts
  retrieval.py         BM25-style ranking for the vault
  ai_engine.py         OpenRouter streaming with fallback, plus the mock provider
  prompts.py           spec, decompose, review, ask and AGENTS.md prompts
  routers/             missions, units, vault, ai, stats
  tests/
frontend/
  src/pages/           Landing, auth, legal, and the app pages
  src/components/      three/ (3D hero), mission/ (graph, board, drawer), layout/, common/
  src/lib/             api client, constants, graph layout, formatting
```
