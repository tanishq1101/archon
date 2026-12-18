"""Command Center aggregates and interactive workspace demo seeding."""
import uuid
from fastapi import APIRouter, Depends

from backend import config, graph
from backend.activity import log_event, now_iso
from backend.auth import get_current_user
from backend.database import db
from backend.routers.missions import serialize, unit_meta

router = APIRouter(prefix="/stats", tags=["Command Center"])


@router.get("")
async def command_center(current_user=Depends(get_current_user)):
    uid = current_user["id"]
    missions = await db.missions.find({"user_id": uid}, order=("created_at", True), limit=200)
    units = await db.units.find({"user_id": uid}, limit=5000)
    events = await db.events.find({"user_id": uid}, order=("created_at", True), limit=24)
    vault_count = await db.vault.count({"user_id": uid})

    mission_titles = {m["id"]: m.get("title") or "Untitled mission" for m in missions}
    by_mission: dict = {}
    for u in units:
        by_mission.setdefault(u.get("project_id"), []).append(u)

    # Annotate ready/blocked state per mission so Command Center can surface actionable units
    for m_units in by_mission.values():
        graph.annotate_states(m_units)

    serialized = [serialize(m, by_mission.get(m["id"], [])) for m in missions]

    status = {s: 0 for s in ("todo", "in_progress", "review", "done")}
    agents: dict = {}
    verdicts = {"PASS": 0, "NEEDS CHANGES": 0, "FAIL": 0}
    est = spent = actual = 0
    in_review = []
    ready_queue = []
    needs_fix = []

    for u in units:
        st = u.get("status", "todo")
        status[st] = status.get(st, 0) + 1
        meta = unit_meta(u)
        agent = meta.get("agent", "claude-code")
        agents[agent] = agents.get(agent, 0) + 1
        tokens = int(meta.get("est_tokens") or 0)
        act = int(meta.get("actual_tokens") or 0)
        est += tokens
        actual += act
        if st == "done":
            spent += act or tokens
        rev = meta.get("review") or {}
        verdict = rev.get("verdict")
        if verdict in verdicts:
            verdicts[verdict] += 1

        item = {
            "id": u["id"],
            "mission_id": u.get("project_id"),
            "mission_title": mission_titles.get(u.get("project_id"), "Mission"),
            "key": meta.get("key") or "U1",
            "title": u.get("title", ""),
            "status": st,
            "wave": u.get("sprint", 1),
            "agent": agent,
            "risk": u.get("priority", "medium"),
            "verdict": verdict,
        }
        if st == "review":
            in_review.append(item)
        elif u.get("ready"):
            ready_queue.append(item)
        if verdict in ("FAIL", "NEEDS CHANGES") and st != "done":
            needs_fix.append(item)

    return {
        "missions": len(missions),
        "active_missions": sum(1 for m in serialized if m["phase"] in ("planned", "executing")),
        "units": status,
        "units_total": len(units),
        "agents": agents,
        "tokens": {"estimated": est, "done": spent, "actual": actual},
        "reviews": verdicts,
        "vault_docs": vault_count,
        "recent_missions": serialized[:6],
        "attention": {
            "in_review": in_review[:8],
            "ready": ready_queue[:8],
            "needs_fix": needs_fix[:8],
        },
        "runtime": {
            "data": db.backend,
            "ai": config.AI_PROVIDER,
            "model": config.DEFAULT_MODEL if config.AI_PROVIDER == "openrouter" else "local-deterministic",
            "auth": "clerk" if config.CLERK_JWKS_URL else "demo",
        },
        "activity": [
            {"type": e.get("type"), "text": e.get("query"), "at": e.get("created_at")} for e in events
        ],
    }


@router.post("/seed-demo", status_code=201)
async def seed_demo_workspace(current_user=Depends(get_current_user)):
    """Populate a live, realistic mission + Context Vault ADRs so operators can explore every feature immediately."""
    uid = current_user["id"]
    now = now_iso()

    mission_id = str(uuid.uuid4())
    spec = """# Multi-Tenant Billing Ledger & Invoice Export
Idempotent double-entry ledger API with CSV/PDF invoice exports and strict tenant isolation.

## Objective
Deliver an auditable billing ledger and self-serve invoice export pipeline built on TypeScript, FastAPI, React, and PostgreSQL. Every write must be idempotent, integer-cent accurate, and verified through Archon's Review Gate before merge.

## Non-goals
- Real-time card processing or custom payment gateway integrations.
- Native iOS/Android clients; the web workbench remains responsive down to 375 px.
- Multi-currency FX hedging beyond USD/EUR settlement snapshots.

## Users & scenarios
- Finance operators filter invoices by date range and export signed CSV/PDF bundles in under 2 seconds.
- Platform services post ledger entries with an `Idempotency-Key` header so retries never double-charge.
- Security auditors verify every query enforces `tenant_id` scoping and structured request IDs.

## Constraints
- Stack: TypeScript, React, FastAPI, PostgreSQL, Redis.
- Integer cents only — zero floating-point currency math.
- All endpoints validate input strictly and return `{error, message, request_id}`.
- Autonomy: supervised; agents execute scoped units, principals approve high-risk merges.

## Acceptance criteria
- [ ] Double-entry postings balance to zero across every transaction batch.
- [ ] Duplicate `Idempotency-Key` requests return the original receipt without duplicating rows.
- [ ] Unauthenticated requests to `/api/invoices/*` return HTTP 401.
- [ ] CSV & PDF export endpoints honor `from`/`to` ISO date filters and escape formula injection.
- [ ] All unit verify suites (`pytest`, `npm test`) pass cleanly.
"""

    mission = {
        "id": mission_id,
        "user_id": uid,
        "title": "Multi-Tenant Billing Ledger & Export",
        "description": "Idempotent double-entry ledger API with CSV/PDF invoice exports and strict tenant isolation.",
        "idea": "Build a multi-tenant double-entry billing ledger with idempotent transaction posting and date-filtered CSV/PDF invoice exports.",
        "ai_blueprint": spec,
        "tech_stack": ["TypeScript", "React", "FastAPI", "PostgreSQL", "Redis"],
        "status": "executing",
        "created_at": now,
        "meta": {
            "constraints": "Integer cents only. Strict tenant RLS. Signed export links expiring in 15m.",
            "autonomy": "supervised",
            "repo": "github.com/archon-collective/billing-ledger",
            "budget_tokens": 1_500_000,
            "updated_at": now,
        },
    }
    await db.missions.insert(mission)

    seed_units = [
        ("U1", "Author ledger schema & reversible migrations", "chore", "done", "high", 3, 1, "claude-code", [],
         ["db/migrations/010_ledger.sql", "src/models/ledger.py"],
         ["Double-entry constraint enforced at DB level", "Down migration rolls back cleanly"],
         ["alembic upgrade head && alembic downgrade -1"], 84_000, 79_200, {"verdict": "PASS", "at": now}),
        ("U2", "Define OpenAPI invoice & ledger contract", "feature", "done", "low", 2, 1, "codex", [],
         ["api/openapi-billing.yaml", "web/src/types/billing.ts"],
         ["OpenAPI schema passes redocly lint", "Generated TypeScript types compile with zero errors"],
         ["npx @redocly/cli lint api/openapi-billing.yaml"], 62_000, 58_400, {"verdict": "PASS", "at": now}),
        ("U3", "Ratify tenant RLS & retention ADR", "research", "done", "high", 1, 1, "human", [],
         ["docs/adr/004-tenant-rls.md"],
         ["ADR specifies 7-year ledger retention and Postgres RLS policy"],
         ["test -f docs/adr/004-tenant-rls.md"], 32_000, 24_000, {"verdict": "PASS", "at": now}),
        ("U4", "Implement idempotent posting service", "feature", "review", "critical", 5, 2, "claude-code", ["U1", "U2"],
         ["src/services/posting.py", "tests/test_posting.py"],
         ["Replayed Idempotency-Key returns cached ledger receipt", "Unbalanced postings raise HTTP 422"],
         ["pytest tests/test_posting.py -q"], 128_000, 114_500, None),
        ("U5", "Build date-filtered CSV/PDF export route", "feature", "in_progress", "high", 5, 2, "claude-code", ["U1", "U2", "U3"],
         ["src/routes/exports.py", "tests/test_exports.py"],
         ["Export respects from/to ISO date range", "Formula characters (=, +, -, @) escaped in CSV cells", "Unauthenticated requests return 401"],
         ["pytest tests/test_exports.py -q"], 124_000, 0, None),
        ("U6", "Craft invoice workbench & filter drawer UI", "feature", "in_progress", "medium", 5, 2, "cursor", ["U2"],
         ["web/src/pages/Billing.tsx", "web/src/components/InvoiceFilters.tsx"],
         ["Responsive layout verified at 375px and 1440px", "Empty and error states rendered"],
         ["npm run test -- billing"], 118_000, 0, None),
        ("U7", "Wire frontend export flow & download telemetry", "feature", "todo", "medium", 3, 3, "cursor", ["U5", "U6"],
         ["web/src/lib/billingApi.ts", "web/src/pages/Billing.tsx"],
         ["Clicking Export downloads CSV/PDF and surfaces toast feedback", "Handles 401/422 errors gracefully"],
         ["npm run test:e2e -- billing-export"], 86_000, 0, None),
        ("U8", "Add structured audit logging & reconciliation job", "chore", "todo", "medium", 3, 3, "codex", ["U4"],
         ["src/jobs/reconcile.py", "tests/test_reconcile.py"],
         ["Nightly reconciliation verifies debit/credit parity and emits JSON request_id logs"],
         ["pytest tests/test_reconcile.py -q"], 82_000, 0, None),
    ]

    unit_rows = []
    for key, title, lane_type, st, risk, cx, wave, agent, deps, files, acc, ver, est_tok, act_tok, rev in seed_units:
        unit_rows.append({
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "project_id": mission_id,
            "title": title,
            "description": (
                f"**Goal:** {title} for *Multi-Tenant Billing Ledger & Export*.\n\n"
                "**Execution Plan:**\n"
                "1. Inspect `AGENTS.md` and ADR-004 before editing.\n"
                f"2. Restrict changes strictly to: {', '.join(files)}.\n"
                "3. Keep currency math in integer cents and validate every input boundary.\n"
                "4. Run the verification suite and submit the unified diff to the Review Gate."
            ),
            "status": st,
            "priority": risk,
            "story_points": cx,
            "sprint": wave,
            "type": lane_type,
            "created_at": now,
            "meta": {
                "key": key,
                "agent": agent,
                "files": files,
                "acceptance": acc,
                "verify": ver,
                "depends_on": deps,
                "est_tokens": est_tok,
                "actual_tokens": act_tok,
                **({"review": rev} if rev else {}),
            },
        })
    graph.sanitize(unit_rows)
    await db.units.insert_many(unit_rows)

    existing_vault = await db.vault.find({"user_id": uid}, limit=50)
    existing_titles = {d.get("title") for d in existing_vault}
    vault_seeds = [
        (
            "ADR-004: Tenant Isolation & Postgres RLS",
            "adr",
            mission_id,
            "# ADR-004: Tenant Isolation & Row-Level Security\n\n"
            "## Decision\nEvery multi-tenant table MUST include a non-null `tenant_id` column and enforce Row-Level Security (RLS) policies.\n\n"
            "## Guardrails for Coding Agents\n- Never query billing or ledger tables without an explicit `tenant_id` predicate.\n"
            "- Never log raw API keys, session tokens, or customer PII.\n"
            "- All migrations must include a reversible rollback path.",
        ),
        (
            "API Error Envelope & Structured Logging",
            "convention",
            None,
            "# API Error Envelope Standard\n\n"
            "All FastAPI & Node endpoints must return deterministic JSON errors:\n"
            "```json\n{\"error\": \"ValidationError\", \"message\": \"Human readable explanation\", \"request_id\": \"req_...\"}\n```\n\n"
            "## Rules\n- Never leak raw stack traces or SQL errors to clients.\n"
            "- Always attach `request_id` to structured JSON logs.\n"
            "- Avoid `console.log` or bare `print()` calls in committed code.",
        ),
        (
            "Zero-Downtime Deployment & Rollback Runbook",
            "runbook",
            None,
            "# Deployment & Rollback Runbook\n\n"
            "1. Run `pytest` and `npm run build` on a clean checkout.\n"
            "2. Apply expand-only database migrations before deploying new application code.\n"
            "3. Verify `/api/health` returns `{\"status\": \"OK\"}` on the canary revision.\n"
            "4. To rollback immediately, run `make rollback` and verify error budget recovery within 5 minutes.",
        ),
    ]
    created_docs = 0
    for title, kind, proj_id, content in vault_seeds:
        if title in existing_titles:
            continue
        await db.vault.insert({
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "title": title,
            "content": content,
            "source_type": kind,
            "project_id": proj_id,
            "word_count": len(content.split()),
            "created_at": now,
        })
        created_docs += 1

    await log_event(uid, "mission.created", mission["title"])
    await log_event(uid, "mission.planned", f"{mission['title']}: {len(unit_rows)} units across 3 waves")
    await log_event(uid, "review.pass", "U1 Author ledger schema & reversible migrations")
    await log_event(uid, "unit.review", "U4 Implement idempotent posting service")
    if created_docs:
        await log_event(uid, "vault.added", f"Loaded {created_docs} institutional vault records")

    return {
        "mission_id": mission_id,
        "units_created": len(unit_rows),
        "vault_docs_created": created_docs,
    }
