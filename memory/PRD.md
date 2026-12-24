# Meridian: Product Requirements

_Last revised 2026-12. Supersedes the GhostBoard / Archon blueprint-generator PRD._

## Why the old product was retired

The previous product generated project blueprints, sprint tickets and "AI CTO" chat answers. By late 2026
every coding agent and chat assistant does that inline, for free, with the repo open. A separate web app
that writes a plan for a human to read no longer earns a tab.

What did not get solved: teams now run several coding agents at once (Claude Code, Codex CLI, Cursor
agents, Copilot's agent, Gemini CLI), and the failure modes moved:

- Agents receive vague tasks and fill the gaps with guesses.
- Two agents edit the same files or build on interfaces that do not exist yet.
- "Done" means "the agent stopped", not "the acceptance criteria are met".
- Team conventions live in people's heads, so every agent relearns them or ignores them.

## Product

Meridian is mission control for AI coding agents. It plans and gates agent work; it does not execute it.

| Capability | Requirement |
| --- | --- |
| Mission spec | Compile a one-line intent into a spec with objective, non-goals, constraints, interfaces, risks and checkable acceptance criteria. Stream it. Ground it on the context vault. Editable by hand. |
| Work graph | Split the spec into 5 to 12 units. Each unit has a key, lane, brief, files in scope, acceptance checks, verify commands, dependencies, complexity, risk, suggested agent and token estimate. Reject dependency cycles. Compute parallel waves and the critical path. |
| Dispatch | Per-unit agent prompt to copy, and a whole-mission markdown handoff. |
| Execution tracking | Graph view and board view over the same units: Queued, Running, In review, Merged. Units with unmerged dependencies are shown as locked. |
| Review gate | Given a diff or agent output plus criteria, return `PASS`, `NEEDS CHANGES` or `FAIL` with per-criterion evidence and findings. Record the verdict on the unit. |
| Context vault | Store ADRs, conventions, API contracts, runbooks. Ranked retrieval with citations. Compile an `AGENTS.md`. |
| Command center | Missions, unit pipeline, agent routing, token budget, review outcomes, activity feed. |

### Non-goals (for now)

- Running agents or holding repo credentials.
- GitHub App integration (pull PR diffs automatically, post verdicts as checks). This is the most valuable
  next step and the largest one.
- Multi-user workspaces and roles.

## Users

Engineers and tech leads who already use at least one coding agent and want to run several in parallel
without losing control of scope and quality.

## Architecture

- Frontend: Vite, React 19, Tailwind, Framer Motion, react-three-fiber hero (lazy loaded), Clerk.
- Backend: FastAPI, SQLite (local persistent default) or Supabase Postgres, Clerk JWKS verification, OpenRouter with fallback models.
- Dev modes: persistent SQLite (or in-memory for tests) and a deterministic mock model when credentials are missing, refused in
  production.
- Storage reuses the original `ghostboard_*` tables plus a `meta` jsonb column (migration 002).

## Known gaps

- Retrieval is BM25-style keyword ranking, not embeddings. Fine for tens of documents, weak for hundreds.
- Token estimates come from the model and are not calibrated against real agent runs.
- The review gate only sees what is pasted. It cannot run the verify commands itself.
- Leaked keys flagged in the earlier security review must still be rotated in the provider dashboards.
