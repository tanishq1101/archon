"""Command Center aggregates and multi-sample interactive workspace seeding."""
import asyncio
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend import ai_engine, config, graph
from backend.activity import log_events, now_iso
from backend.auth import get_current_user
from backend.database import db
from backend.routers.missions import UNIT_SUMMARY, summary, unit_meta

router = APIRouter(prefix="/stats", tags=["Command Center"])


@router.get("")
async def command_center(current_user=Depends(get_current_user)):
    uid = current_user["id"]
    missions, units, events, vault_count = await asyncio.gather(
        db.missions.find({"user_id": uid}, order=("created_at", True), limit=200),
        db.units.find({"user_id": uid}, order=("created_at", True), limit=5000, columns=UNIT_SUMMARY),
        db.events.find({"user_id": uid}, order=("created_at", True), limit=28),
        db.vault.count({"user_id": uid}),
    )

    mission_titles = {m["id"]: m.get("title") or "Untitled mission" for m in missions}
    by_mission: dict = {}
    for u in units:
        by_mission.setdefault(u.get("project_id"), []).append(u)

    for m_units in by_mission.values():
        graph.annotate_states(m_units)

    serialized = [summary(m, by_mission.get(m["id"], [])) for m in missions]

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
        "shipped_missions": sum(1 for m in serialized if m["phase"] == "shipped"),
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
            "model": ai_engine.primary_model(),
            "auth": "clerk" if config.CLERK_JWKS_URL else "demo",
        },
        "activity": [
            {"type": e.get("type"), "text": e.get("query"), "at": e.get("created_at")} for e in events
        ],
    }


def _demo_missions_catalog(now: str) -> list:
    return [
        {
            "preset": "billing",
            "title": "Multi-Tenant Billing Ledger & Export",
            "description": "Idempotent double-entry ledger API with signed CSV/PDF invoice exports and strict tenant RLS.",
            "idea": "Build a multi-tenant double-entry billing ledger with idempotent transaction posting and date-filtered CSV/PDF invoice exports.",
            "tech_stack": ["TypeScript", "React", "FastAPI", "PostgreSQL", "Redis"],
            "status": "executing",
            "constraints": "Integer cents only. Strict tenant RLS. Signed export links expiring in 15m.",
            "autonomy": "supervised",
            "repo": "github.com/meridian-eng/billing-ledger",
            "budget_tokens": 1_500_000,
            "spec": """# Multi-Tenant Billing Ledger & Export
Idempotent double-entry ledger API with signed CSV/PDF invoice exports and strict tenant isolation.

## Objective
Deliver an auditable billing ledger and self-serve invoice export pipeline built on TypeScript, FastAPI, React, and PostgreSQL. Every write must be idempotent, integer-cent accurate, and verified through Meridian's Review Gate before merge.

## Non-goals
- Real-time card acquiring or custom payment gateway integrations.
- Native iOS/Android binaries; the web workbench remains responsive down to 375 px.
- Multi-currency FX hedging beyond settled USD/EUR snapshots.

## Users & scenarios
- Finance operators filter invoices by ISO date range and export signed CSV/PDF bundles in under 2 seconds.
- Platform services post ledger entries with an `Idempotency-Key` header so retries never double-charge.
- Security auditors verify every query enforces `tenant_id` scoping and structured request IDs.

## Constraints & invariants
- Stack: TypeScript, React, FastAPI, PostgreSQL, Redis.
- Integer cents only — zero floating-point currency math (`[ADR-004]`).
- All endpoints validate input strictly and return `{error, message, request_id}` (`[API Error Envelope]`).
- Autonomy: `supervised` — agents execute scoped units; principals approve high-risk merges.

## Acceptance criteria
- [ ] Double-entry postings balance to zero across every transaction batch.
- [ ] Duplicate `Idempotency-Key` requests return the original receipt without duplicating rows.
- [ ] Unauthenticated requests to `/api/invoices/*` return HTTP 401.
- [ ] CSV & PDF export endpoints honor `date_from`/`date_to` ISO filters and escape formula injection (`=`, `+`, `-`, `@`).
- [ ] All unit verify suites (`pytest`, `npm test`) pass cleanly.
""",
            "units": [
                ("U1", "Author ledger schema & reversible migrations", "chore", "done", "high", 3, 1, "claude-code", [],
                 ["db/migrations/010_ledger.sql", "src/models/ledger.py"],
                 ["Double-entry constraint enforced at DB level", "Down migration rolls back cleanly"],
                 ["alembic upgrade head && alembic downgrade -1"], 84_000, 79_200, {"verdict": "PASS", "summary": "Schema enforces integer cents, tenant_id index, and clean rollback.", "at": now}),
                ("U2", "Define OpenAPI invoice & ledger contract", "feature", "done", "low", 2, 1, "codex", [],
                 ["api/openapi-billing.yaml", "web/src/types/billing.ts"],
                 ["OpenAPI schema passes redocly lint", "Generated TypeScript types compile with zero errors"],
                 ["npx @redocly/cli lint api/openapi-billing.yaml"], 62_000, 58_400, {"verdict": "PASS", "summary": "OpenAPI 3.1 contract and generated TS client types verified.", "at": now}),
                ("U3", "Ratify tenant RLS & retention ADR", "research", "done", "high", 1, 1, "human", [],
                 ["docs/adr/004-tenant-rls.md"],
                 ["ADR specifies 7-year ledger retention and Postgres RLS policy"],
                 ["test -f docs/adr/004-tenant-rls.md"], 32_000, 24_000, {"verdict": "PASS", "summary": "ADR-004 ratified with mandatory tenant_id predicate guardrails.", "at": now}),
                ("U4", "Implement idempotent posting service", "feature", "review", "critical", 5, 2, "claude-code", ["U1", "U2"],
                 ["src/services/posting.py", "tests/test_posting.py"],
                 ["Replayed Idempotency-Key returns cached ledger receipt", "Unbalanced postings raise HTTP 422", "Every query scopes by tenant_id"],
                 ["pytest tests/test_posting.py -q"], 128_000, 114_500, None),
                ("U5", "Build date-filtered CSV/PDF export route", "feature", "in_progress", "high", 5, 2, "claude-code", ["U1", "U2", "U3"],
                 ["src/routes/exports.py", "tests/test_exports.py"],
                 ["Export respects date_from/date_to ISO range", "Formula characters (=, +, -, @) escaped in CSV cells", "Unauthenticated requests return 401"],
                 ["pytest tests/test_exports.py -q"], 124_000, 48_000, None),
                ("U6", "Craft invoice workbench & filter drawer UI", "feature", "in_progress", "medium", 5, 2, "cursor", ["U2"],
                 ["web/src/pages/Billing.tsx", "web/src/components/InvoiceFilters.tsx"],
                 ["Responsive layout verified at 375px and 1440px", "Loading, empty and error states rendered"],
                 ["npm run test -- billing"], 118_000, 52_000, None),
                ("U7", "Wire frontend export flow & download telemetry", "feature", "todo", "medium", 3, 3, "cursor", ["U5", "U6"],
                 ["web/src/lib/billingApi.ts", "web/src/hooks/useInvoiceExport.ts"],
                 ["Clicking Export downloads CSV/PDF and surfaces toast feedback", "Handles 401/422 errors gracefully"],
                 ["npm run test:e2e -- billing-export"], 86_000, 0, None),
                ("U8", "Add structured audit logging & reconciliation job", "chore", "todo", "medium", 3, 3, "codex", ["U4"],
                 ["src/jobs/reconcile.py", "tests/test_reconcile.py"],
                 ["Nightly reconciliation verifies debit/credit parity and emits JSON request_id logs"],
                 ["pytest tests/test_reconcile.py -q"], 82_000, 0, None),
            ],
        },
        {
            "preset": "saml",
            "title": "Enterprise SAML 2.0 & SCIM Directory Sync",
            "description": "Okta & Entra ID SAML single sign-on with SCIM 2.0 user provisioning and zero disruption to email login.",
            "idea": "Add enterprise SAML 2.0 single sign-on and SCIM 2.0 directory sync to our multi-tenant Next.js SaaS while preserving existing email login.",
            "tech_stack": ["TypeScript", "Next.js", "PostgreSQL", "Clerk", "Redis"],
            "status": "planned",
            "constraints": "Strict XML signature validation, replay nonce cache, 60-second SCIM session revocation.",
            "autonomy": "supervised",
            "repo": "github.com/meridian-eng/enterprise-sso",
            "budget_tokens": 1_000_000,
            "spec": """# Enterprise SAML 2.0 & SCIM Directory Sync
Multi-tenant SAML 2.0 authentication and SCIM 2.0 directory lifecycle sync alongside existing passwordless login.

## Objective
Enable enterprise tenants to enforce Okta, Microsoft Entra ID, and Google Workspace SAML 2.0 SSO plus automated SCIM 2.0 provisioning without disrupting existing non-SSO workspaces.

## Non-goals
- Custom self-hosted IdP server implementation.
- Legacy LDAP bind connectors.

## Acceptance criteria
- [ ] SAML assertions validate XML cryptographic signatures, audience, issuer, and replay nonces.
- [ ] SCIM `POST /scim/v2/Users` and `PATCH` deprovisioning revoke active sessions within 60 seconds.
- [ ] Existing email sign-in remains unaffected for non-enforced domains.
- [ ] All auth mutations record structured audit events without logging raw tokens.
""",
            "units": [
                ("U1", "Author SSO connection & SCIM directory schema", "chore", "todo", "high", 3, 1, "claude-code", [],
                 ["db/migrations/014_sso_scim.sql", "src/db/schema/sso.ts"],
                 ["Tenant domain mapping & SCIM token hash tables created", "Reversible migration verified"],
                 ["npm run db:migrate && npm run db:rollback"], 78_000, 0, None),
                ("U2", "Define SAML & SCIM 2.0 OpenAPI contracts", "feature", "todo", "low", 2, 1, "codex", [],
                 ["api/openapi-sso.yaml", "src/types/scim.ts"],
                 ["RFC 7644 SCIM User/Group schemas pass lint"],
                 ["npx @redocly/cli lint api/openapi-sso.yaml"], 56_000, 0, None),
                ("U3", "Implement XML signature & replay guard service", "feature", "todo", "critical", 5, 2, "claude-code", ["U1", "U2"],
                 ["src/services/samlVerifier.ts", "tests/samlVerifier.test.ts"],
                 ["Tampered or replayed SAML assertions return 401", "Clock skew bounded to 120s"],
                 ["npm test -- samlVerifier"], 126_000, 0, None),
                ("U4", "Build SCIM 2.0 provisioning & revocation routes", "feature", "todo", "high", 5, 2, "claude-code", ["U1", "U2"],
                 ["src/app/api/scim/v2/users/route.ts", "tests/scimUsers.test.ts"],
                 ["Deactivated SCIM user sessions purged from Redis within 60s", "Bearer SCIM token validated in constant time"],
                 ["npm test -- scimUsers"], 118_000, 0, None),
                ("U5", "Build IT Admin SSO domain & metadata setup UI", "feature", "todo", "medium", 3, 2, "cursor", ["U2"],
                 ["src/app/settings/sso/page.tsx", "src/components/sso/MetadataUpload.tsx"],
                 ["DNS TXT verification state & IdP XML preview rendered cleanly"],
                 ["npm test -- sso-settings"], 92_000, 0, None),
                ("U6", "Wire login domain discovery & fallback callback", "feature", "todo", "high", 3, 3, "cursor", ["U3", "U5"],
                 ["src/app/sign-in/sso-callback/page.tsx", "src/lib/ssoClient.ts"],
                 ["Enforced SSO domains redirect cleanly; non-SSO emails keep standard login"],
                 ["npm run test:e2e -- sso-login"], 84_000, 0, None),
                ("U7", "Add immutable security audit log & rate limiter", "chore", "todo", "medium", 2, 3, "codex", ["U3", "U4"],
                 ["src/lib/securityAudit.ts", "tests/securityAudit.test.ts"],
                 ["Every SSO/SCIM event logged with request_id and zero raw tokens"],
                 ["npm test -- securityAudit"], 64_000, 0, None),
            ],
        },
        {
            "preset": "migration",
            "title": "Zero-Downtime Express to Fastify API Migration",
            "description": "Shadow-traffic parity migration of 42 public REST endpoints with <30s canary rollback and 100% contract parity.",
            "idea": "Migrate our public REST API from Express to Fastify with zero downtime, shadow-traffic parity checks, and identical JSON responses.",
            "tech_stack": ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Docker"],
            "status": "shipped",
            "constraints": "100% status/body parity on recorded fixtures. p95 latency <= 110ms. Instant env-flag rollback.",
            "autonomy": "assisted",
            "repo": "github.com/meridian-eng/api-gateway-v2",
            "budget_tokens": 1_000_000,
            "spec": """# Zero-Downtime Express to Fastify API Migration
Incremental strangler-fig migration of public REST routes from Express 4 to Fastify 5 with automated parity verification.

## Objective
Port all core public endpoints to Fastify with TypeBox schema validation, achieving a 38% p95 latency reduction and zero breaking contract changes.

## Acceptance criteria
- [x] 100% of migrated routes match Express status codes, headers, and error envelopes on shadow-traffic replay.
- [x] Canary proxy shifts traffic 5% -> 50% -> 100% with <30s rollback.
- [x] All unit and contract suites pass Review Gate verification.
""",
            "units": [
                ("U1", "Capture Express golden request/response fixtures", "chore", "done", "medium", 2, 1, "codex", [],
                 ["tests/fixtures/golden-routes.json", "scripts/captureParity.ts"],
                 ["42 endpoint fixtures captured with auth & error cases"],
                 ["npm test -- parity-fixtures"], 54_000, 49_800, {"verdict": "PASS", "summary": "Golden contract fixtures verified across 42 routes.", "at": now}),
                ("U2", "Compile shared TypeBox JSON error & DTO schemas", "feature", "done", "low", 2, 1, "codex", [],
                 ["src/schemas/common.ts", "src/schemas/orders.ts"],
                 ["422 validation errors match legacy `{error, message, request_id}` shape"],
                 ["npm test -- schemas"], 58_000, 53_100, {"verdict": "PASS", "summary": "100% envelope parity confirmed.", "at": now}),
                ("U3", "Implement Fastify auth & request_id hooks", "feature", "done", "high", 3, 2, "claude-code", ["U2"],
                 ["src/fastify/plugins/auth.ts", "tests/fastifyAuth.test.ts"],
                 ["401/403 behavior matches Express middleware byte-for-byte"],
                 ["npm test -- fastifyAuth"], 82_000, 77_400, {"verdict": "PASS", "summary": "Auth hook and request_id propagation verified.", "at": now}),
                ("U4", "Port orders & customers handlers to Fastify", "feature", "done", "medium", 5, 2, "claude-code", ["U1", "U2"],
                 ["src/fastify/routes/orders.ts", "src/fastify/routes/customers.ts"],
                 ["All 42 golden fixtures pass against Fastify handlers"],
                 ["npm test -- golden-replay"], 116_000, 108_900, {"verdict": "PASS", "summary": "All 42 route parity checks green; p95 down 39%.", "at": now}),
                ("U5", "Build shadow-traffic parity & latency dashboard", "feature", "done", "low", 3, 2, "cursor", ["U1"],
                 ["web/src/pages/ParityDashboard.tsx"],
                 ["Displays live mismatch count and p95 latency delta"],
                 ["npm test -- parity-dashboard"], 76_000, 71_200, {"verdict": "PASS", "summary": "Responsive operator dashboard verified.", "at": now}),
                ("U6", "Flip canary router to 100% & lock CI parity gate", "chore", "done", "high", 2, 3, "claude-code", ["U3", "U4", "U5"],
                 ["src/ProxyRouter.ts", ".github/workflows/parity.yml"],
                 ["Rollback toggle verified in <10s; CI blocks any contract drift"],
                 ["npm run test:ci"], 62_000, 58_600, {"verdict": "PASS", "summary": "Canary rollout complete and CI parity gate active.", "at": now}),
            ],
        },
    ]


@router.post("/seed-demo", status_code=201)
async def seed_demo_workspace(
    preset: Optional[str] = Query(default="all", description="Sample preset: all, billing, saml, or migration"),
    current_user=Depends(get_current_user),
):
    """Populate realistic sample missions + Context Vault records idempotently so operators can explore every feature immediately."""
    uid = current_user["id"]
    now = now_iso()

    existing_missions, existing_vault = await asyncio.gather(
        db.missions.find({"user_id": uid}, order=("created_at", True), limit=100, columns=("id", "title")),
        db.vault.find({"user_id": uid}, limit=100, columns=("title",)),
    )
    by_title = {m.get("title"): m for m in existing_missions}

    catalog = _demo_missions_catalog(now)
    selected = [c for c in catalog if preset == "all" or c["preset"] == preset] or [catalog[0]]

    first_mission_id = None
    mission_rows, unit_rows, vault_rows, events = [], [], [], []

    for item in selected:
        if item["title"] in by_title:
            existing_m = by_title[item["title"]]
            if first_mission_id is None:
                first_mission_id = existing_m["id"]
            continue

        mission_id = str(uuid.uuid4())
        if first_mission_id is None:
            first_mission_id = mission_id

        mission = {
            "id": mission_id,
            "user_id": uid,
            "title": item["title"],
            "description": item["description"],
            "idea": item["idea"],
            "ai_blueprint": item["spec"],
            "tech_stack": item["tech_stack"],
            "status": item["status"],
            "created_at": now,
            "meta": {
                "constraints": item["constraints"],
                "autonomy": item["autonomy"],
                "repo": item["repo"],
                "budget_tokens": item["budget_tokens"],
                "updated_at": now,
            },
        }
        mission_rows.append(mission)

        rows = []
        for key, title, lane_type, st, risk, cx, wave, agent, deps, files, acc, ver, est_tok, act_tok, rev in item["units"]:
            rows.append({
                "id": str(uuid.uuid4()),
                "user_id": uid,
                "project_id": mission_id,
                "title": title,
                "description": (
                    f"**Goal:** {title} for *{item['title']}*.\n\n"
                    "**Execution Plan:**\n"
                    "1. Read `AGENTS.md` and relevant Context Vault ADRs before editing.\n"
                    f"2. Restrict changes strictly to: `{', '.join(files)}`.\n"
                    f"3. Respect mission constraints: {item['constraints']}\n"
                    "4. Run the verification suite and submit `git diff` to the Meridian Review Gate."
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
        graph.sanitize(rows)
        unit_rows += rows
        waves = max(r["sprint"] for r in rows)
        events += [
            ("mission.created", item["title"]),
            ("mission.planned", f"{item['title']}: {len(rows)} units in {waves} waves"),
        ]

    existing_titles = {d.get("title") for d in existing_vault}
    vault_seeds = [
        (
            "ADR-004: Tenant Isolation & Postgres RLS",
            "adr",
            None,
            "# ADR-004: Tenant Isolation & Row-Level Security\n\n"
            "## Decision\nEvery multi-tenant table MUST include a non-null `tenant_id` column and enforce Row-Level Security (RLS) policies.\n\n"
            "## Guardrails for Coding Agents\n"
            "- Never query billing, user, or ledger tables without an explicit `tenant_id` predicate.\n"
            "- Never log raw API keys, session tokens, SAML assertions, or customer PII.\n"
            "- All database migrations must include a tested, reversible down-migration.",
        ),
        (
            "API Error Envelope & Structured Logging",
            "api",
            None,
            "# API Error Envelope Standard\n\n"
            "All FastAPI & Node/TypeScript endpoints must return deterministic JSON errors:\n"
            "```json\n{\"error\": \"ValidationError\", \"message\": \"Human readable explanation\", \"request_id\": \"req_9f82c1\"}\n```\n\n"
            "## Rules\n"
            "- Return HTTP 401 for missing/invalid tokens, HTTP 403 for cross-tenant access, and HTTP 422 for schema validation errors.\n"
            "- Never leak raw stack traces or database driver errors to clients.\n"
            "- Attach `request_id` to all structured JSON log entries; never leave `console.log` or `print()` in committed code.",
        ),
        (
            "Zero-Downtime Deployment & Rollback Runbook",
            "runbook",
            None,
            "# Deployment & Rollback Runbook\n\n"
            "1. Run `pytest` and `npm run build` on a clean checkout before opening any release PR.\n"
            "2. Apply expand-only database migrations prior to rolling out new application containers.\n"
            "3. Verify `/api/health` returns `{\"status\": \"OK\"}` on the canary instance.\n"
            "4. To rollback immediately, run `make rollback` and confirm p95 latency & error budget recovery within 5 minutes.",
        ),
        (
            "Secret Hygiene & SQL Injection Prevention Standard",
            "convention",
            None,
            "# Security & Review Gate Baseline\n\n"
            "- Load all third-party credentials (`STRIPE_SECRET_KEY`, `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) exclusively from environment variables.\n"
            "- Use parameterized SQL queries (`$1`, `:param`, or typed ORM bindings) — zero string concatenation in SQL.\n"
            "- Escape leading `=`, `+`, `-`, `@` characters in user-controlled CSV exports to prevent spreadsheet formula injection.\n"
            "- Every feature unit must ship with at least one authenticated happy-path test and one 401/422 failure-path test.",
        ),
    ]
    for title, kind, proj_id, content in vault_seeds:
        if title in existing_titles:
            continue
        vault_rows.append({
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "title": title,
            "content": content,
            "source_type": kind,
            "project_id": proj_id,
            "word_count": len(content.split()),
            "created_at": now,
        })

    # Missions first: units and vault records point at them.
    await db.missions.insert_many(mission_rows)
    await asyncio.gather(db.units.insert_many(unit_rows), db.vault.insert_many(vault_rows))

    if mission_rows:
        events += [
            ("review.pass", "U1 Author ledger schema & reversible migrations"),
            ("unit.review", "U4 Implement idempotent posting service (waiting for review)"),
        ]
    if vault_rows:
        events.append(("vault.added", f"Loaded {len(vault_rows)} sample vault records"))
    if events:
        await log_events(uid, events)

    # Already seeded: still report how many units the first sample has.
    units_total = len(unit_rows)
    if not units_total and first_mission_id:
        units_total = await db.units.count({"user_id": uid, "project_id": first_mission_id})

    return {
        "mission_id": first_mission_id,
        "missions_created": len(mission_rows),
        "units_created": units_total,
        "vault_docs_created": len(vault_rows),
    }
