"""Community Collective: dispatches, shared agent blueprints, and engineering guilds."""
from datetime import datetime, timezone
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from backend.auth import get_current_user

router = APIRouter(prefix="/community", tags=["Community Collective"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# Rich curated seed data for the Archon Agentic Collective
_POSTS: List[dict] = [
    {
        "id": "post-01",
        "title": "Zero-Collision Multi-Agent Refactors Across 400+ TypeScript Modules",
        "summary": "How our Systems Guild partitioned a monolithic billing API into 11 orthogonal agent waves with strict file ownership boundaries and deterministic review gates.",
        "body": "When running Claude Code and Codex in parallel on a live financial ledger, merge conflicts are the least of your worries — semantic drift is.\n\nWe codified three invariants in our Context Vault before dispatching Wave 1:\n1. Strict file-path exclusivity per unit so no two agents ever touch the same DTO.\n2. Contract-first Zod schemas merged in Wave 1 before any downstream UI or worker unit begins.\n3. Automated Review Gate checks rejecting any silent catch block or missing idempotency key.\n\nResult: 11 units merged in 46 minutes with zero rollbacks.",
        "category": "Architecture",
        "tags": ["Work Graphs", "TypeScript", "Multi-Agent", "Billing"],
        "cover": "/images/hero-atrium.jpg",
        "author": {"name": "Elena Vance", "role": "Principal Systems Architect", "handle": "@elena.v", "initials": "EV", "tone": "#14533C"},
        "guild": "Distributed Systems",
        "likes": 148,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-16T09:15:00Z",
        "comments": [
            {
                "id": "c-101",
                "author": "Marcus Osei",
                "role": "Security Verification Lead",
                "initials": "MO",
                "text": "The contract-first Wave 1 discipline cut our review gate failures by 70%. We adopted this exact pattern for our OAuth migration.",
                "created_at": "2026-12-16T11:20:00Z",
            },
            {
                "id": "c-102",
                "author": "Kenji Takahashi",
                "role": "Staff Infrastructure Engineer",
                "initials": "KT",
                "text": "Did you cap token budgets per unit or let Wave 2 spike? Curious how you kept Codex focused on the ledger helpers.",
                "created_at": "2026-12-16T14:05:00Z",
            },
        ],
    },
    {
        "id": "post-02",
        "title": "Designing Deterministic Review Gates for Regulated FinTech Diffs",
        "summary": "A practical rulebook for turning SOC2, PCI-DSS, and internal audit policies into executable acceptance checks inside Archon's Review Gate.",
        "body": "Traditional code review fails under agentic volume because human reviewers fatigue after 400 lines of diff.\n\nBy compiling compliance invariants into our Context Vault and linking every unit's acceptance criteria directly to verifiable evidence, Archon's Review Gate caught two hardcoded webhook secrets and one missing tenant-isolation filter before a single PR reached GitHub.",
        "category": "Security Gates",
        "tags": ["SOC2", "FinTech", "Review Gate", "Compliance"],
        "cover": "/images/blueprint-security.jpg",
        "author": {"name": "Marcus Osei", "role": "VP Security Engineering", "handle": "@mosei", "initials": "MO", "tone": "#8A6A32"},
        "guild": "Verification & Audit",
        "likes": 119,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-15T17:40:00Z",
        "comments": [
            {
                "id": "c-103",
                "author": "Amara Patel",
                "role": "AI Reliability Director",
                "initials": "AP",
                "text": "Published our companion vault template in the Blueprints library for anyone running Postgres RLS verification.",
                "created_at": "2026-12-15T20:10:00Z",
            }
        ],
    },
    {
        "id": "post-03",
        "title": "Why Institutional Engineering Teams Treat AGENTS.md Like a Charter",
        "summary": "Static READMEs decay in weeks. Compiling AGENTS.md dynamically from curated Architecture Decision Records keeps every coding agent aligned.",
        "body": "Every time a new convention is ratified — error envelope shapes, structured logging fields, migration naming — we record a crisp ADR in Archon's Context Vault and recompile AGENTS.md.\n\nWhether a contributor launches Claude Code, Cursor, or Gemini CLI, every agent starts from identical institutional ground truth.",
        "category": "Playbooks",
        "tags": ["AGENTS.md", "Context Vault", "ADRs", "Governance"],
        "cover": "/images/blueprint-knowledge.jpg",
        "author": {"name": "Amara Patel", "role": "AI Platform Lead", "handle": "@amara.p", "initials": "AP", "tone": "#1D3B32"},
        "guild": "Context Architecture",
        "likes": 94,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-14T13:10:00Z",
        "comments": [],
    },
    {
        "id": "post-04",
        "title": "Benchmarking Parallel Agent Waves: 3x Faster Delivery at Half the Token Spend",
        "summary": "Empirical findings from 84 production missions comparing monolithic agent prompts against DAG-scheduled Archon work graphs.",
        "body": "When an agent receives a 2,000-word mega-prompt, context degradation causes thrashing and redundant edits. Decomposing the same objective into 7–9 focused units with explicit file scopes reduced total token consumption by 48% and raised first-pass review acceptance from 41% to 89%.",
        "category": "Research",
        "tags": ["Benchmarks", "Token Economics", "DAG", "Telemetry"],
        "cover": "/images/blueprint-distributed.jpg",
        "author": {"name": "Kenji Takahashi", "role": "Principal Researcher", "handle": "@kenji.t", "initials": "KT", "tone": "#2E403B"},
        "guild": "Agent Economics",
        "likes": 176,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-13T08:30:00Z",
        "comments": [
            {
                "id": "c-104",
                "author": "Soren Lindqvist",
                "role": "Founding Partner",
                "initials": "SL",
                "text": "The 41% to 89% first-pass jump mirrors what we see across portfolio engineering teams. Scope discipline beats raw context length every time.",
                "created_at": "2026-12-13T10:15:00Z",
            }
        ],
    },
    {
        "id": "post-05",
        "title": "Showcase: Migrating a Real-Time Portfolio Engine from Express to Fastify",
        "summary": "Complete post-mortem, wave breakdown, and verification suite from a zero-downtime API migration executed by four coordinated agents.",
        "body": "We kept legacy Express routes live behind a shadow traffic proxy while Wave 2 agents ported route handlers and schema validators in parallel. Every route passed parity snapshots before traffic cutover.",
        "category": "Showcase",
        "tags": ["Fastify", "Zero-Downtime", "Migration", "Node.js"],
        "cover": "/images/compute-sanctuary.jpg",
        "author": {"name": "Soren Lindqvist", "role": "Technical Partner", "handle": "@soren", "initials": "SL", "tone": "#6E552A"},
        "guild": "Distributed Systems",
        "likes": 82,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-11T15:25:00Z",
        "comments": [],
    },
    {
        "id": "post-06",
        "title": "Curating High-Signal Acceptance Criteria That Agents Cannot Game",
        "summary": "How to write falsifiable behavioral checks instead of vague prose so review verdicts carry real engineering certainty.",
        "body": "Avoid criteria like 'handles errors gracefully.' Instead specify exact status codes, payload keys, latency bounds, and edge cases. Agents execute brilliantly when the finish line is unambiguous.",
        "category": "Playbooks",
        "tags": ["Specs", "Testing", "Quality", "Prompts"],
        "cover": "/images/orchestration-studio.jpg",
        "author": {"name": "Claire Beaumont", "role": "Staff Product Engineer", "handle": "@claire.b", "initials": "CB", "tone": "#1B4332"},
        "guild": "Product & Design Systems",
        "likes": 112,
        "liked_by": set(),
        "bookmarked_by": set(),
        "created_at": "2026-12-10T11:50:00Z",
        "comments": [],
    },
]

_BLUEPRINTS: List[dict] = [
    {
        "id": "bp-01",
        "title": "Zero-Downtime Multi-Tenant Ledger Engine",
        "category": "Financial Systems",
        "cover": "/images/blueprint-ledger.jpg",
        "summary": "Double-entry accounting core with idempotent posting APIs, strict Postgres RLS tenant isolation, and automated balance reconciliation.",
        "intent": "Build a double-entry financial ledger API with idempotent transaction posting, strict row-level tenant isolation, audit logs, and automated daily balance reconciliation.",
        "constraints": "Zero floating-point arithmetic (integer cents only). All writes must be atomic and idempotent. 100% test coverage on reconciliation invariants.",
        "stack": ["TypeScript", "PostgreSQL", "FastAPI", "Redis", "Docker"],
        "autonomy": "supervised",
        "budget_tokens": 1_500_000,
        "waves": 4,
        "units_count": 9,
        "stars": 342,
        "forks": 89,
        "starred_by": set(),
        "author": "Elena Vance",
        "verified": True,
    },
    {
        "id": "bp-02",
        "title": "Enterprise SAML & SCIM Identity Federation",
        "category": "Security & Auth",
        "cover": "/images/blueprint-security.jpg",
        "summary": "Drop-in SSO federation supporting Okta, Entra ID, and Google Workspace with JIT provisioning and zero disruption to existing email auth.",
        "intent": "Add enterprise SAML 2.0 single sign-on and SCIM directory provisioning to our multi-tenant SaaS while preserving existing passwordless login and audit trails.",
        "constraints": "Strict signature verification, replay attack protection, zero breaking changes to existing sessions.",
        "stack": ["TypeScript", "Next.js", "PostgreSQL", "Clerk", "Redis"],
        "autonomy": "supervised",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 8,
        "stars": 287,
        "forks": 74,
        "starred_by": set(),
        "author": "Marcus Osei",
        "verified": True,
    },
    {
        "id": "bp-03",
        "title": "Autonomous Incident Timeline & On-Call Orchestrator",
        "category": "Infrastructure",
        "cover": "/images/compute-sanctuary.jpg",
        "summary": "Correlates PagerDuty alerts, deployment commits, and Slack threads into structured post-mortem timelines with shift handoff briefs.",
        "intent": "Build an incident command platform that ingests webhook alerts, correlates recent git deploys, aggregates Slack investigation threads, and generates shift handoff summaries.",
        "constraints": "Sub-second webhook ingestion, idempotent event deduplication, RBAC for sensitive incident channels.",
        "stack": ["Python", "FastAPI", "React", "PostgreSQL", "Docker"],
        "autonomy": "assisted",
        "budget_tokens": 1_500_000,
        "waves": 3,
        "units_count": 10,
        "stars": 231,
        "forks": 63,
        "starred_by": set(),
        "author": "Kenji Takahashi",
        "verified": True,
    },
    {
        "id": "bp-04",
        "title": "Distributed Event Mesh & Replay Pipeline",
        "category": "Distributed Systems",
        "cover": "/images/blueprint-distributed.jpg",
        "summary": "High-throughput event ingestion pipeline with dead-letter queues, schema registry validation, and point-in-time replay tooling.",
        "intent": "Architect a fault-tolerant event streaming pipeline with strict schema validation, exponential backoff retries, dead-letter inspection UI, and point-in-time replay.",
        "constraints": "At-least-once delivery with idempotent consumers, p99 ingestion under 40ms.",
        "stack": ["Go", "PostgreSQL", "Redis", "Docker", "AWS"],
        "autonomy": "assisted",
        "budget_tokens": 3_000_000,
        "waves": 4,
        "units_count": 11,
        "stars": 418,
        "forks": 112,
        "starred_by": set(),
        "author": "Elena Vance",
        "verified": True,
    },
    {
        "id": "bp-05",
        "title": "Institutional Research Archive & Citation Engine",
        "category": "Knowledge & AI",
        "cover": "/images/blueprint-knowledge.jpg",
        "summary": "Hybrid BM25 + semantic citation workspace for investment memos, technical ADRs, and compliance filings with inline provenance checks.",
        "intent": "Build a private research archive with document ingestion, hybrid ranked retrieval, verifiable inline citations, and automated briefing compilation.",
        "constraints": "Zero hallucinated citations; every claim must link to a verbatim passage and document ID.",
        "stack": ["Python", "FastAPI", "React", "Supabase", "Tailwind"],
        "autonomy": "assisted",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 7,
        "stars": 195,
        "forks": 49,
        "starred_by": set(),
        "author": "Amara Patel",
        "verified": True,
    },
    {
        "id": "bp-06",
        "title": "Parallel Design System & Token Migration Swarm",
        "category": "Design Systems",
        "cover": "/images/blueprint-swarm.jpg",
        "summary": "Orchestrated migration of 120+ UI components to semantic design tokens with visual regression baselines and WCAG AA verification.",
        "intent": "Migrate an existing React application to a unified semantic design token system with accessible Radix primitives, automated Storybook snapshots, and zero visual regressions.",
        "constraints": "Strict WCAG AA contrast compliance, zero breaking prop changes for consumer routes.",
        "stack": ["React", "Vite", "TypeScript", "Tailwind"],
        "autonomy": "autonomous",
        "budget_tokens": 1_500_000,
        "waves": 4,
        "units_count": 9,
        "stars": 264,
        "forks": 81,
        "starred_by": set(),
        "author": "Claire Beaumont",
        "verified": True,
    },
    {
        "id": "bp-07",
        "title": "Real-Time Treasury & Cashflow Telemetry Portal",
        "category": "Financial Systems",
        "cover": "/images/fund-boardroom.jpg",
        "summary": "Executive portfolio reporting workbench with live multi-currency FX aggregation, PDF LP letter exports, and granular audit permissions.",
        "intent": "Create an executive treasury and LP reporting portal with multi-currency exposure rollups, downloadable PDF/CSV statements, and role-based partner access.",
        "constraints": "Deterministic currency rounding, signed export URLs expiring in 15 minutes.",
        "stack": ["TypeScript", "Next.js", "PostgreSQL", "Stripe", "Vercel"],
        "autonomy": "supervised",
        "budget_tokens": 1_500_000,
        "waves": 3,
        "units_count": 8,
        "stars": 178,
        "forks": 44,
        "starred_by": set(),
        "author": "Soren Lindqvist",
        "verified": True,
    },
    {
        "id": "bp-08",
        "title": "Automated Compliance & Diff Security Sentinel",
        "category": "Security & Auth",
        "cover": "/images/study-horology-gears.jpg",
        "summary": "CI-integrated diff auditor detecting secrets, SQL injection, broken authz, and dependency drift with structured remediation patches.",
        "intent": "Build an automated pull request security sentinel that evaluates git diffs against OWASP rules, verifies tenant isolation, and posts structured pass/fail verdicts.",
        "constraints": "Zero secret logging, deterministic rule checks paired with model reasoning.",
        "stack": ["Python", "FastAPI", "Docker", "AWS"],
        "autonomy": "supervised",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 7,
        "stars": 309,
        "forks": 92,
        "starred_by": set(),
        "author": "Marcus Osei",
        "verified": True,
    },
]

_GUILDS: List[dict] = [
    {
        "id": "guild-systems",
        "name": "Distributed Systems Guild",
        "tagline": "High-throughput engines, consensus, storage internals, and zero-downtime migrations.",
        "cover": "/images/compute-sanctuary.jpg",
        "members": 1420,
        "blueprints": 38,
        "lead": "Elena Vance",
        "joined_by": set(),
        "tags": ["Rust", "Go", "PostgreSQL", "DAG Orchestration"],
    },
    {
        "id": "guild-verification",
        "name": "Verification & Security Audit",
        "tagline": "Deterministic review gates, formal invariants, SOC2 automation, and threat modeling.",
        "cover": "/images/blueprint-security.jpg",
        "members": 985,
        "blueprints": 29,
        "lead": "Marcus Osei",
        "joined_by": set(),
        "tags": ["AppSec", "RLS", "Zero-Trust", "Compliance"],
    },
    {
        "id": "guild-context",
        "name": "Context & Knowledge Architecture",
        "tagline": "Institutional ADRs, AGENTS.md compilers, citation-grounded RAG, and team memory.",
        "cover": "/images/blueprint-knowledge.jpg",
        "members": 1160,
        "blueprints": 31,
        "lead": "Amara Patel",
        "joined_by": set(),
        "tags": ["AGENTS.md", "ADRs", "Retrieval", "Specs"],
    },
    {
        "id": "guild-capital",
        "name": "Quantitative & Capital Systems",
        "tagline": "Institutional ledgers, treasury pipelines, risk engines, and portfolio analytics.",
        "cover": "/images/fund-boardroom.jpg",
        "members": 760,
        "blueprints": 24,
        "lead": "Soren Lindqvist",
        "joined_by": set(),
        "tags": ["Ledgers", "FinTech", "Telemetry", "Audit"],
    },
    {
        "id": "guild-craft",
        "name": "Editorial Craft & Design Engineering",
        "tagline": "Bespoke interaction choreography, design token systems, and accessible UI architecture.",
        "cover": "/images/glass-pavilion.jpg",
        "members": 1290,
        "blueprints": 42,
        "lead": "Claire Beaumont",
        "joined_by": set(),
        "tags": ["React", "Motion", "Typography", "Design Systems"],
    },
    {
        "id": "guild-economics",
        "name": "Agent Economics & Benchmarking",
        "tagline": "Token budgets, model routing, latency profiling, and multi-agent evaluation suites.",
        "cover": "/images/blueprint-distributed.jpg",
        "members": 840,
        "blueprints": 19,
        "lead": "Kenji Takahashi",
        "joined_by": set(),
        "tags": ["Eval", "Benchmarks", "Routing", "Budgets"],
    },
]

_FELLOWS: List[dict] = [
    {"id": "f-1", "name": "Elena Vance", "role": "Principal Systems Architect", "location": "Zurich", "guild": "Distributed Systems", "missions_shipped": 64, "blueprints": 14, "initials": "EV", "cover": "/images/study-travertine-light.jpg", "bio": "Former core storage engineer. Leads multi-agent DAG architecture and zero-collision migration standards."},
    {"id": "f-2", "name": "Marcus Osei", "role": "VP Security Engineering", "location": "London", "guild": "Verification & Audit", "missions_shipped": 51, "blueprints": 11, "initials": "MO", "cover": "/images/study-horology-gears.jpg", "bio": "Designs automated review gates and cryptographic audit verification for regulated financial institutions."},
    {"id": "f-3", "name": "Amara Patel", "role": "AI Platform Director", "location": "San Francisco", "guild": "Context Architecture", "missions_shipped": 47, "blueprints": 9, "initials": "AP", "cover": "/images/study-zurich-stacks.jpg", "bio": "Pioneered living AGENTS.md compilation from versioned Architecture Decision Records."},
    {"id": "f-4", "name": "Kenji Takahashi", "role": "Staff Infrastructure Researcher", "location": "Tokyo", "guild": "Agent Economics", "missions_shipped": 58, "blueprints": 12, "initials": "KT", "cover": "/images/study-prism-refraction.jpg", "bio": "Publishes empirical benchmarks on parallel agent waves, token efficiency, and merge velocity."},
    {"id": "f-5", "name": "Soren Lindqvist", "role": "Founding Technical Partner", "location": "Stockholm", "guild": "Capital Systems", "missions_shipped": 39, "blueprints": 8, "initials": "SL", "cover": "/images/study-walnut-library.jpg", "bio": "Advises institutional funds and sovereign tech teams on governed autonomous software delivery."},
    {"id": "f-6", "name": "Claire Beaumont", "role": "Staff Design Engineer", "location": "Paris", "guild": "Editorial Craft", "missions_shipped": 44, "blueprints": 10, "initials": "CB", "cover": "/images/study-water-reflection.jpg", "bio": "Crafts tactile editorial interfaces, motion architecture, and accessible design token libraries."},
]


def _serialize_post(post: dict, uid: Optional[str] = None) -> dict:
    return {
        "id": post["id"],
        "title": post["title"],
        "summary": post["summary"],
        "body": post["body"],
        "category": post["category"],
        "tags": post["tags"],
        "cover": post["cover"],
        "author": post["author"],
        "guild": post["guild"],
        "likes": post["likes"],
        "liked": bool(uid and uid in post["liked_by"]),
        "bookmarked": bool(uid and uid in post["bookmarked_by"]),
        "is_owner": bool(uid and post.get("author_id") == uid),
        "comments": post["comments"],
        "created_at": post["created_at"],
    }


def _serialize_blueprint(bp: dict, uid: Optional[str] = None) -> dict:
    return {
        "id": bp["id"],
        "title": bp["title"],
        "category": bp["category"],
        "cover": bp["cover"],
        "summary": bp["summary"],
        "intent": bp["intent"],
        "constraints": bp["constraints"],
        "stack": bp["stack"],
        "autonomy": bp["autonomy"],
        "budget_tokens": bp["budget_tokens"],
        "waves": bp["waves"],
        "units_count": bp["units_count"],
        "stars": bp["stars"],
        "forks": bp["forks"],
        "starred": bool(uid and uid in bp["starred_by"]),
        "author": bp["author"],
        "verified": bp["verified"],
    }


def _serialize_guild(g: dict, uid: Optional[str] = None) -> dict:
    return {
        "id": g["id"],
        "name": g["name"],
        "tagline": g["tagline"],
        "cover": g["cover"],
        "members": g["members"] + len(g["joined_by"]),
        "blueprints": g["blueprints"],
        "lead": g["lead"],
        "joined": bool(uid and uid in g["joined_by"]),
        "tags": g["tags"],
    }


class CreatePostIn(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    summary: str = Field(..., min_length=10, max_length=320)
    body: str = Field(..., min_length=10, max_length=6000)
    category: str = Field("Architecture", max_length=40)
    guild: str = Field("Distributed Systems", max_length=60)
    tags: List[str] = Field(default_factory=list)
    cover: str = Field("/images/hero-atrium.jpg", max_length=200)


class CreateCommentIn(BaseModel):
    text: str = Field(..., min_length=2, max_length=1200)


class CreateBlueprintIn(BaseModel):
    title: str = Field(..., min_length=4, max_length=140)
    category: str = Field("Distributed Systems", max_length=60)
    summary: str = Field(..., min_length=10, max_length=320)
    intent: str = Field(..., min_length=10, max_length=4000)
    constraints: str = Field("", max_length=2000)
    stack: List[str] = Field(default_factory=list)
    autonomy: str = Field("supervised", max_length=30)
    budget_tokens: int = Field(1_500_000, ge=100_000, le=50_000_000)
    waves: int = Field(3, ge=1, le=12)
    units_count: int = Field(8, ge=1, le=30)
    cover: str = Field("/images/blueprint-distributed.jpg", max_length=200)


@router.get("/overview")
async def community_overview():
    """Public summary for landing showcase and community previews."""
    joined_total = sum(len(g["joined_by"]) for g in _GUILDS)
    return {
        "metrics": {
            "builders": 6455 + joined_total,
            "blueprints": 175 + len(_BLUEPRINTS),
            "verified_merges": 42890,
            "active_guilds": len(_GUILDS),
        },
        "featured_posts": [_serialize_post(p) for p in _POSTS[:4]],
        "featured_blueprints": [_serialize_blueprint(b) for b in _BLUEPRINTS[:6]],
        "guilds": [_serialize_guild(g) for g in _GUILDS],
        "fellows": _FELLOWS,
    }


@router.get("/posts")
async def list_posts(
    category: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    uid = current_user["id"]
    items = _POSTS
    if category and category.lower() != "all":
        items = [p for p in items if p["category"].lower() == category.lower()]
    if q:
        ql = q.lower()
        items = [
            p for p in items
            if ql in p["title"].lower() or ql in p["summary"].lower() or any(ql in t.lower() for t in p["tags"])
        ]
    return [_serialize_post(p, uid) for p in items]


@router.post("/posts", status_code=201)
async def create_post(payload: CreatePostIn, current_user=Depends(get_current_user)):
    name = current_user.get("name") or "Operator"
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "OP"
    handle = "@" + name.lower().replace(" ", ".")
    cover = payload.cover if payload.cover.startswith("/images/") else "/images/hero-atrium.jpg"
    post = {
        "id": f"post-{uuid.uuid4().hex[:8]}",
        "title": payload.title.strip(),
        "summary": payload.summary.strip(),
        "body": payload.body.strip(),
        "category": payload.category.strip() or "Architecture",
        "tags": [t.strip() for t in payload.tags if t.strip()][:6],
        "cover": cover,
        "author": {"name": name, "role": "Collective Member", "handle": handle, "initials": initials, "tone": "#14533C"},
        "author_id": current_user["id"],
        "guild": payload.guild.strip() or "Distributed Systems",
        "likes": 1,
        "liked_by": {current_user["id"]},
        "bookmarked_by": set(),
        "created_at": _now_iso(),
        "comments": [],
    }
    _POSTS.insert(0, post)
    return _serialize_post(post, current_user["id"])


@router.delete("/posts/{post_id}")
async def delete_post(post_id: str, current_user=Depends(get_current_user)):
    idx = next((i for i, p in enumerate(_POSTS) if p["id"] == post_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    if _POSTS[idx].get("author_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the dispatch author can delete it")
    _POSTS.pop(idx)
    return {"deleted": True}


@router.post("/posts/{post_id}/like")
async def toggle_like(post_id: str, current_user=Depends(get_current_user)):
    post = next((p for p in _POSTS if p["id"] == post_id), None)
    if not post:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    uid = current_user["id"]
    if uid in post["liked_by"]:
        post["liked_by"].remove(uid)
        post["likes"] = max(0, post["likes"] - 1)
    else:
        post["liked_by"].add(uid)
        post["likes"] += 1
    return _serialize_post(post, uid)


@router.post("/posts/{post_id}/bookmark")
async def toggle_bookmark(post_id: str, current_user=Depends(get_current_user)):
    post = next((p for p in _POSTS if p["id"] == post_id), None)
    if not post:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    uid = current_user["id"]
    if uid in post["bookmarked_by"]:
        post["bookmarked_by"].remove(uid)
    else:
        post["bookmarked_by"].add(uid)
    return _serialize_post(post, uid)


@router.post("/posts/{post_id}/comments", status_code=201)
async def add_comment(post_id: str, payload: CreateCommentIn, current_user=Depends(get_current_user)):
    post = next((p for p in _POSTS if p["id"] == post_id), None)
    if not post:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    name = current_user.get("name") or "Operator"
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "OP"
    comment = {
        "id": f"c-{uuid.uuid4().hex[:8]}",
        "author": name,
        "role": "Collective Member",
        "initials": initials,
        "text": payload.text.strip(),
        "created_at": _now_iso(),
    }
    post["comments"].append(comment)
    return _serialize_post(post, current_user["id"])


@router.get("/blueprints")
async def list_blueprints(
    category: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    uid = current_user["id"]
    items = _BLUEPRINTS
    if category and category.lower() != "all":
        items = [b for b in items if b["category"].lower() == category.lower()]
    if q:
        ql = q.lower()
        items = [
            b for b in items
            if ql in b["title"].lower() or ql in b["summary"].lower() or any(ql in s.lower() for s in b["stack"])
        ]
    return [_serialize_blueprint(b, uid) for b in items]


@router.post("/blueprints", status_code=201)
async def publish_blueprint(payload: CreateBlueprintIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    name = current_user.get("name") or "Operator"
    cover = payload.cover if payload.cover.startswith("/images/") else "/images/blueprint-distributed.jpg"
    autonomy = payload.autonomy if payload.autonomy in ("supervised", "assisted", "autonomous") else "supervised"
    bp = {
        "id": f"bp-{uuid.uuid4().hex[:8]}",
        "title": payload.title.strip(),
        "category": payload.category.strip() or "Distributed Systems",
        "cover": cover,
        "summary": payload.summary.strip(),
        "intent": payload.intent.strip(),
        "constraints": payload.constraints.strip() or "Strict file-scope isolation and deterministic Review Gate verification.",
        "stack": [s.strip() for s in payload.stack if s.strip()][:8] or ["TypeScript", "FastAPI", "PostgreSQL"],
        "autonomy": autonomy,
        "budget_tokens": payload.budget_tokens,
        "waves": payload.waves,
        "units_count": payload.units_count,
        "stars": 1,
        "forks": 0,
        "starred_by": {uid},
        "author": name,
        "verified": True,
    }
    _BLUEPRINTS.insert(0, bp)
    return _serialize_blueprint(bp, uid)


@router.post("/blueprints/{bp_id}/star")
async def toggle_star_blueprint(bp_id: str, current_user=Depends(get_current_user)):
    bp = next((b for b in _BLUEPRINTS if b["id"] == bp_id), None)
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    uid = current_user["id"]
    if uid in bp["starred_by"]:
        bp["starred_by"].remove(uid)
        bp["stars"] = max(0, bp["stars"] - 1)
    else:
        bp["starred_by"].add(uid)
        bp["stars"] += 1
    return _serialize_blueprint(bp, uid)


@router.post("/blueprints/{bp_id}/fork")
async def fork_blueprint(bp_id: str, current_user=Depends(get_current_user)):
    bp = next((b for b in _BLUEPRINTS if b["id"] == bp_id), None)
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    bp["forks"] += 1
    return {
        "blueprint": _serialize_blueprint(bp, current_user["id"]),
        "mission_draft": {
            "title": bp["title"],
            "intent": bp["intent"],
            "constraints": bp["constraints"],
            "stack": bp["stack"],
            "autonomy": bp["autonomy"],
            "budget_tokens": bp["budget_tokens"],
        },
    }


@router.get("/guilds")
async def list_guilds(current_user=Depends(get_current_user)):
    uid = current_user["id"]
    return {
        "guilds": [_serialize_guild(g, uid) for g in _GUILDS],
        "fellows": _FELLOWS,
    }


@router.get("/guilds/{guild_id}")
async def get_guild_detail(guild_id: str, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    g = next((x for x in _GUILDS if x["id"] == guild_id), None)
    if not g:
        raise HTTPException(status_code=404, detail="Guild not found")
    tokens = {t.lower() for t in g["tags"]} | {w.lower() for w in g["name"].split() if len(w) > 3}
    posts = [
        _serialize_post(p, uid)
        for p in _POSTS
        if p["guild"].lower() in g["name"].lower()
        or g["lead"] == p["author"].get("name")
        or any(t.lower() in tokens for t in p["tags"])
    ]
    blueprints = [
        _serialize_blueprint(b, uid)
        for b in _BLUEPRINTS
        if b["author"] == g["lead"] or any(t.lower() in tokens for t in b["stack"])
    ]
    lead_fellow = next((f for f in _FELLOWS if f["name"] == g["lead"]), None)
    return {
        "guild": _serialize_guild(g, uid),
        "lead_fellow": lead_fellow,
        "posts": posts[:6],
        "blueprints": blueprints[:6],
    }


@router.post("/guilds/{guild_id}/toggle")
async def toggle_guild(guild_id: str, current_user=Depends(get_current_user)):
    g = next((x for x in _GUILDS if x["id"] == guild_id), None)
    if not g:
        raise HTTPException(status_code=404, detail="Guild not found")
    uid = current_user["id"]
    if uid in g["joined_by"]:
        g["joined_by"].remove(uid)
    else:
        g["joined_by"].add(uid)
    return _serialize_guild(g, uid)
