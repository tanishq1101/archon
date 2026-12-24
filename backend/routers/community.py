"""Engineering Community: persistent posts, reusable mission blueprints, and working groups."""
import asyncio
from collections import Counter
from datetime import datetime, timezone
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from backend.auth import get_current_user
from backend.database import db

router = APIRouter(prefix="/community", tags=["Community"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# 26 distinct non-repeating images across 6 posts, 8 blueprints, 6 groups, and 6 maintainers
_SEED_POSTS: List[dict] = [
    {
        "id": "post-01",
        "title": "Splitting a 400-File TypeScript Billing Service Across Four Agents Without Merge Conflicts",
        "summary": "How we broke a legacy billing codebase into 11 scoped tasks with strict folder ownership so Claude Code and Codex could run in parallel.",
        "body": "When four coding agents edit the same repository at once, merge conflicts are only half the problem. The real issue is two agents changing shared types in incompatible ways.\n\nBefore starting Wave 1, we put three simple rules in our Context Vault:\n1. Every unit owns a strict list of files—no two tasks in the same wave can touch the same DTO or schema file.\n2. Shared Zod schemas and OpenAPI types ship first in Wave 1 before any route or UI task begins.\n3. Every branch goes through the Review Gate to catch empty catch blocks, missing auth checks, and missing idempotency keys.\n\nAll 11 units merged in under an hour with zero rollbacks.",
        "category": "Architecture",
        "tags": ["Work Graphs", "TypeScript", "Parallel Agents", "Billing"],
        "cover": "/images/eng-workspace-terminal.jpg",
        "author": {"name": "Elena Vance", "role": "Staff Backend Engineer", "handle": "@elena.v", "initials": "EV", "tone": "#14533C"},
        "guild": "Distributed Systems",
        "likes": 48,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-16T09:15:00Z",
        "comments": [
            {
                "id": "c-101",
                "author": "Marcus Osei",
                "role": "Security Engineering Lead",
                "initials": "MO",
                "text": "Shipping shared schemas in Wave 1 cut our review rejections by more than half. We used the same setup for our OAuth migration.",
                "created_at": "2026-12-16T11:20:00Z",
            },
            {
                "id": "c-102",
                "author": "Kenji Takahashi",
                "role": "Infrastructure Engineer",
                "initials": "KT",
                "text": "Did you set a strict token budget per unit or let the API routes take more context? Curious how you kept Codex scoped to the ledger helpers.",
                "created_at": "2026-12-16T14:05:00Z",
            },
        ],
    },
    {
        "id": "post-02",
        "title": "Catching Hardcoded Keys and Missing Tenant Filters Before Code Review",
        "summary": "How we turned our SOC2 and internal security checklist into repeatable Review Gate checks for every agent-written pull request.",
        "body": "Human reviewers start skimming once a pull request crosses 400 lines, and coding agents easily generate twice that in ten minutes.\n\nWe saved our security rules in the Context Vault and tied each unit's acceptance criteria to concrete diff evidence. On the first week in production, the Review Gate flagged two hardcoded webhook secrets and a SQL query missing a `tenant_id` filter before anyone even opened GitHub.",
        "category": "Security",
        "tags": ["Security", "FinTech", "Review Gate", "SOC2"],
        "cover": "/images/study-horology-gears.jpg",
        "author": {"name": "Marcus Osei", "role": "Security Engineering Lead", "handle": "@mosei", "initials": "MO", "tone": "#8A6A32"},
        "guild": "Security & Testing",
        "likes": 39,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-15T17:40:00Z",
        "comments": [
            {
                "id": "c-103",
                "author": "Amara Patel",
                "role": "Platform Engineering Lead",
                "initials": "AP",
                "text": "I shared our matching Postgres RLS checklist in the Blueprints library if anyone wants to copy the exact acceptance rules.",
                "created_at": "2026-12-15T20:10:00Z",
            }
        ],
    },
    {
        "id": "post-03",
        "title": "Why We Compile AGENTS.md From Real Architecture Notes Instead of Hand-Editing It",
        "summary": "Static README files go stale within weeks. Generating AGENTS.md directly from versioned ADRs keeps Claude Code, Codex, and Cursor consistent.",
        "body": "Whenever our team agrees on a convention—like our JSON error response format, structured log fields, or migration naming—we write a short ADR in the Context Vault and recompile `AGENTS.md`.\n\nNow every engineer and every coding agent starts from the same up-to-date repository rules without repeating instructions in chat.",
        "category": "Workflows",
        "tags": ["AGENTS.md", "Context Vault", "ADRs", "Documentation"],
        "cover": "/images/study-zurich-stacks.jpg",
        "author": {"name": "Amara Patel", "role": "Platform Engineering Lead", "handle": "@amara.p", "initials": "AP", "tone": "#1D3B32"},
        "guild": "Context & Docs",
        "likes": 34,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-14T13:10:00Z",
        "comments": [],
    },
    {
        "id": "post-04",
        "title": "Measured Results: Parallel Work Graphs Cut Token Usage by 48% Across 84 Shipped Features",
        "summary": "Data from 84 real engineering tasks comparing one long monolithic prompt against small, dependency-ordered agent units.",
        "body": "When you hand an agent a 2,000-word prompt asking for schema, API routes, frontend screens, and tests in one shot, context gets noisy and the agent starts rewriting its own files.\n\nBreaking the same feature into 7 to 9 focused units with explicit file lists cut total token spend by 48% and raised first-pass review acceptance from 41% to 89%.",
        "category": "Benchmarks",
        "tags": ["Benchmarks", "Token Spend", "DAG", "Metrics"],
        "cover": "/images/study-prism-refraction.jpg",
        "author": {"name": "Kenji Takahashi", "role": "Infrastructure Engineer", "handle": "@kenji.t", "initials": "KT", "tone": "#2E403B"},
        "guild": "Performance & Cost",
        "likes": 62,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-13T08:30:00Z",
        "comments": [
            {
                "id": "c-104",
                "author": "Soren Lindqvist",
                "role": "Engineering Advisor",
                "initials": "SL",
                "text": "That 41% to 89% jump matches what we saw on our payments team. Tight file scopes beat bigger context windows every time.",
                "created_at": "2026-12-13T10:15:00Z",
            }
        ],
    },
    {
        "id": "post-05",
        "title": "Case Study: Moving a Production API From Express to Fastify With Zero Downtime",
        "summary": "Step-by-step wave plan, shadow-traffic parity tests, and lessons from running four agents on a live API migration.",
        "body": "We kept the legacy Express routes serving production behind a shadow-traffic proxy while Wave 2 agents ported handlers and request validators in parallel. Each endpoint had to match status codes and response bodies on recorded traffic before we flipped traffic over.",
        "category": "Case Studies",
        "tags": ["Fastify", "Zero-Downtime", "Migration", "Node.js"],
        "cover": "/images/eng-server-racks.jpg",
        "author": {"name": "Soren Lindqvist", "role": "Engineering Advisor", "handle": "@soren", "initials": "SL", "tone": "#6E552A"},
        "guild": "Distributed Systems",
        "likes": 29,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-11T15:25:00Z",
        "comments": [],
    },
    {
        "id": "post-06",
        "title": "Writing Clear Acceptance Criteria That Agents Cannot Misinterpret",
        "summary": "How to replace vague requirements like 'handle errors cleanly' with concrete status codes, payload checks, and runnable test commands.",
        "body": "Agents struggle with fuzzy goals. Instead of writing 'handles bad input gracefully', write 'returns HTTP 422 with `{error, message}` when `date_from` is after `date_to`'. When the finish line is testable, agents hit it on the first try.",
        "category": "Workflows",
        "tags": ["Specs", "Testing", "Code Quality", "Prompts"],
        "cover": "/images/eng-whiteboard-review.jpg",
        "author": {"name": "Claire Beaumont", "role": "Staff Frontend Engineer", "handle": "@claire.b", "initials": "CB", "tone": "#1B4332"},
        "guild": "Frontend & UI Systems",
        "likes": 41,
        "liked_by": [],
        "bookmarked_by": [],
        "created_at": "2026-12-10T11:50:00Z",
        "comments": [],
    },
]

_SEED_BLUEPRINTS: List[dict] = [
    {
        "id": "bp-01",
        "title": "Multi-Tenant Double-Entry Billing Ledger",
        "category": "Financial Systems",
        "cover": "/images/blueprint-ledger.jpg",
        "summary": "Idempotent transaction posting API using integer cents, Postgres row-level security, and automated daily balance checks.",
        "intent": "Build a double-entry financial ledger API with idempotent transaction posting, strict row-level tenant isolation, audit logs, and automated daily balance reconciliation.",
        "constraints": "Integer cents only (no floating-point currency math). Atomic and idempotent writes. Full test coverage on balance checks.",
        "stack": ["TypeScript", "PostgreSQL", "FastAPI", "Redis", "Docker"],
        "autonomy": "supervised",
        "budget_tokens": 1_500_000,
        "waves": 4,
        "units_count": 9,
        "stars": 142,
        "forks": 38,
        "starred_by": [],
        "author": "Elena Vance",
        "verified": True,
        "created_at": "2026-12-16T08:00:00Z",
    },
    {
        "id": "bp-02",
        "title": "Enterprise SAML 2.0 & SCIM Directory Sync",
        "category": "Security & Auth",
        "cover": "/images/blueprint-security.jpg",
        "summary": "Add Okta, Entra ID, and Google Workspace SSO with just-in-time user provisioning without breaking existing email sign-in.",
        "intent": "Add enterprise SAML 2.0 single sign-on and SCIM directory provisioning to our multi-tenant SaaS while preserving existing passwordless login and audit trails.",
        "constraints": "Strict XML signature verification, replay protection, zero disruption to active user sessions.",
        "stack": ["TypeScript", "Next.js", "PostgreSQL", "Clerk", "Redis"],
        "autonomy": "supervised",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 8,
        "stars": 118,
        "forks": 29,
        "starred_by": [],
        "author": "Marcus Osei",
        "verified": True,
        "created_at": "2026-12-15T08:00:00Z",
    },
    {
        "id": "bp-03",
        "title": "On-Call Incident Timeline & Shift Handoff",
        "category": "Infrastructure",
        "cover": "/images/compute-sanctuary.jpg",
        "summary": "Ingests PagerDuty alerts, links recent git deploys, groups Slack investigation threads, and drafts shift handoff notes.",
        "intent": "Build an incident command tool that ingests webhook alerts, correlates recent git deploys, aggregates Slack investigation threads, and generates shift handoff summaries.",
        "constraints": "Sub-second webhook ingestion, idempotent event deduplication, role-based access for private incident channels.",
        "stack": ["Python", "FastAPI", "React", "PostgreSQL", "Docker"],
        "autonomy": "assisted",
        "budget_tokens": 1_500_000,
        "waves": 3,
        "units_count": 10,
        "stars": 96,
        "forks": 24,
        "starred_by": [],
        "author": "Kenji Takahashi",
        "verified": True,
        "created_at": "2026-12-14T08:00:00Z",
    },
    {
        "id": "bp-04",
        "title": "Event Streaming & Dead-Letter Replay Pipeline",
        "category": "Distributed Systems",
        "cover": "/images/blueprint-distributed.jpg",
        "summary": "High-throughput event ingestion service with schema validation, backoff retries, dead-letter queue UI, and replay tooling.",
        "intent": "Architect a fault-tolerant event streaming pipeline with strict schema validation, exponential backoff retries, dead-letter inspection UI, and point-in-time replay.",
        "constraints": "At-least-once delivery with idempotent consumers, p99 ingestion latency under 40ms.",
        "stack": ["Go", "PostgreSQL", "Redis", "Docker", "AWS"],
        "autonomy": "assisted",
        "budget_tokens": 3_000_000,
        "waves": 4,
        "units_count": 11,
        "stars": 164,
        "forks": 47,
        "starred_by": [],
        "author": "Elena Vance",
        "verified": True,
        "created_at": "2026-12-13T08:00:00Z",
    },
    {
        "id": "bp-05",
        "title": "Internal Knowledge Search & Citation Workbench",
        "category": "Search & AI",
        "cover": "/images/blueprint-knowledge.jpg",
        "summary": "Document archive with BM25 + semantic search, verbatim inline citations, and automated briefing generation.",
        "intent": "Build a private documentation archive with document ingestion, hybrid ranked retrieval, verifiable inline citations, and automated briefing compilation.",
        "constraints": "Every answer must cite a real stored document ID; never fabricate sources.",
        "stack": ["Python", "FastAPI", "React", "Supabase", "Tailwind"],
        "autonomy": "assisted",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 7,
        "stars": 89,
        "forks": 21,
        "starred_by": [],
        "author": "Amara Patel",
        "verified": True,
        "created_at": "2026-12-12T08:00:00Z",
    },
    {
        "id": "bp-06",
        "title": "Design Token & Accessible Component Migration",
        "category": "Frontend Systems",
        "cover": "/images/blueprint-swarm.jpg",
        "summary": "Wave-by-wave migration of 120+ React components to shared semantic tokens with WCAG AA contrast and visual regression checks.",
        "intent": "Migrate an existing React application to a unified semantic design token system with accessible Radix primitives, automated Storybook snapshots, and zero visual regressions.",
        "constraints": "Strict WCAG AA contrast compliance, zero breaking prop changes for consumer routes.",
        "stack": ["React", "Vite", "TypeScript", "Tailwind"],
        "autonomy": "autonomous",
        "budget_tokens": 1_500_000,
        "waves": 4,
        "units_count": 9,
        "stars": 112,
        "forks": 33,
        "starred_by": [],
        "author": "Claire Beaumont",
        "verified": True,
        "created_at": "2026-12-11T08:00:00Z",
    },
    {
        "id": "bp-07",
        "title": "Treasury Cashflow & Statement Export Portal",
        "category": "Financial Systems",
        "cover": "/images/fund-boardroom.jpg",
        "summary": "Reporting workbench with multi-currency balance summaries, signed CSV/PDF downloads, and role-based audit access.",
        "intent": "Create a treasury and financial reporting portal with multi-currency exposure rollups, downloadable PDF/CSV statements, and role-based access.",
        "constraints": "Deterministic currency rounding, signed export URLs expiring in 15 minutes.",
        "stack": ["TypeScript", "Next.js", "PostgreSQL", "Stripe", "Vercel"],
        "autonomy": "supervised",
        "budget_tokens": 1_500_000,
        "waves": 3,
        "units_count": 8,
        "stars": 74,
        "forks": 19,
        "starred_by": [],
        "author": "Soren Lindqvist",
        "verified": True,
        "created_at": "2026-12-10T08:00:00Z",
    },
    {
        "id": "bp-08",
        "title": "Pull Request Security & Diff Audit Bot",
        "category": "Security & Auth",
        "cover": "/images/study-vault-corridor.jpg",
        "summary": "CI-integrated diff checker that catches exposed secrets, SQL injection, missing auth filters, and missing unit tests.",
        "intent": "Build an automated pull request security checker that evaluates git diffs against OWASP rules, verifies tenant isolation, and posts structured pass/fail verdicts.",
        "constraints": "Never log raw secrets; pair deterministic regex rules with LLM diff review.",
        "stack": ["Python", "FastAPI", "Docker", "AWS"],
        "autonomy": "supervised",
        "budget_tokens": 1_000_000,
        "waves": 3,
        "units_count": 7,
        "stars": 131,
        "forks": 36,
        "starred_by": [],
        "author": "Marcus Osei",
        "verified": True,
        "created_at": "2026-12-09T08:00:00Z",
    },
]

_SEED_GUILDS: List[dict] = [
    {
        "id": "guild-systems",
        "name": "Distributed Systems",
        "tagline": "Storage internals, event pipelines, database migrations, and zero-downtime API refactors.",
        "cover": "/images/study-node-display.jpg",
        "members": 284,
        "blueprints": 14,
        "lead": "Elena Vance",
        "joined_by": [],
        "tags": ["Rust", "Go", "PostgreSQL", "Migrations"],
        "created_at": "2026-10-01T00:00:00Z",
    },
    {
        "id": "guild-verification",
        "name": "Security & Testing",
        "tagline": "Automated review gates, tenant isolation checks, OWASP rules, and compliance testing.",
        "cover": "/images/study-brass-caliper.jpg",
        "members": 218,
        "blueprints": 11,
        "lead": "Marcus Osei",
        "joined_by": [],
        "tags": ["AppSec", "RLS", "AuthZ", "Testing"],
        "created_at": "2026-10-02T00:00:00Z",
    },
    {
        "id": "guild-context",
        "name": "Context & Docs",
        "tagline": "Architecture Decision Records, AGENTS.md templates, and citation-backed team search.",
        "cover": "/images/study-walnut-library.jpg",
        "members": 245,
        "blueprints": 12,
        "lead": "Amara Patel",
        "joined_by": [],
        "tags": ["AGENTS.md", "ADRs", "Retrieval", "Specs"],
        "created_at": "2026-10-03T00:00:00Z",
    },
    {
        "id": "guild-capital",
        "name": "Financial & Billing Systems",
        "tagline": "Double-entry ledgers, payment webhooks, reconciliation jobs, and audit trails.",
        "cover": "/images/study-bronze-inlay.jpg",
        "members": 162,
        "blueprints": 9,
        "lead": "Soren Lindqvist",
        "joined_by": [],
        "tags": ["Ledgers", "Billing", "Stripe", "Audit"],
        "created_at": "2026-10-04T00:00:00Z",
    },
    {
        "id": "guild-craft",
        "name": "Frontend & UI Systems",
        "tagline": "Accessible React components, design tokens, smooth motion, and responsive layouts.",
        "cover": "/images/glass-pavilion.jpg",
        "members": 261,
        "blueprints": 16,
        "lead": "Claire Beaumont",
        "joined_by": [],
        "tags": ["React", "TypeScript", "Accessibility", "Design Systems"],
        "created_at": "2026-10-05T00:00:00Z",
    },
    {
        "id": "guild-economics",
        "name": "Performance & Cost",
        "tagline": "Token budgets, model routing, agent evaluation suites, and latency profiling.",
        "cover": "/images/study-fluted-glass.jpg",
        "members": 184,
        "blueprints": 8,
        "lead": "Kenji Takahashi",
        "joined_by": [],
        "tags": ["Benchmarks", "Token Cost", "Eval", "Routing"],
        "created_at": "2026-10-06T00:00:00Z",
    },
]

_FELLOWS: List[dict] = [
    {"id": "f-1", "name": "Elena Vance", "role": "Staff Backend Engineer", "location": "Zurich", "guild": "Distributed Systems", "missions_shipped": 34, "blueprints": 6, "initials": "EV", "cover": "/images/study-travertine-light.jpg", "bio": "Former storage engineer focused on safe database migrations and parallel multi-agent refactors."},
    {"id": "f-2", "name": "Marcus Osei", "role": "Security Engineering Lead", "location": "London", "guild": "Security & Testing", "missions_shipped": 29, "blueprints": 5, "initials": "MO", "cover": "/images/study-emerald-marble.jpg", "bio": "Builds automated diff security gates, SAML/SCIM integrations, and Postgres RLS audit suites."},
    {"id": "f-3", "name": "Amara Patel", "role": "Platform Engineering Lead", "location": "San Francisco", "guild": "Context & Docs", "missions_shipped": 26, "blueprints": 4, "initials": "AP", "cover": "/images/study-pine-window.jpg", "bio": "Maintains open ADR templates and automated AGENTS.md pipelines for engineering teams."},
    {"id": "f-4", "name": "Kenji Takahashi", "role": "Infrastructure Engineer", "location": "Tokyo", "guild": "Performance & Cost", "missions_shipped": 31, "blueprints": 5, "initials": "KT", "cover": "/images/study-dusk-canopy.jpg", "bio": "Publishes real-world token efficiency benchmarks and multi-agent wave scheduling studies."},
    {"id": "f-5", "name": "Soren Lindqvist", "role": "Engineering Advisor", "location": "Stockholm", "guild": "Financial & Billing Systems", "missions_shipped": 22, "blueprints": 4, "initials": "SL", "cover": "/images/study-moss-pavilion.jpg", "bio": "Helps fintech and SaaS teams adopt structured specs and automated release verification."},
    {"id": "f-6", "name": "Claire Beaumont", "role": "Staff Frontend Engineer", "location": "Paris", "guild": "Frontend & UI Systems", "missions_shipped": 27, "blueprints": 5, "initials": "CB", "cover": "/images/study-water-reflection.jpg", "bio": "Focuses on accessible component libraries, clean interaction design, and visual regression testing."},
]

_seed_lock = asyncio.Lock()


async def _ensure_seeded() -> None:
    """Seed community tables once if empty, preserving user edits across restarts."""
    async with _seed_lock:
        if await db.community_posts.count({}) == 0:
            await db.community_posts.insert_many(_SEED_POSTS)
        if await db.community_blueprints.count({}) == 0:
            await db.community_blueprints.insert_many(_SEED_BLUEPRINTS)
        if await db.community_guilds.count({}) == 0:
            await db.community_guilds.insert_many(_SEED_GUILDS)


def _serialize_post(post: dict, uid: Optional[str] = None) -> dict:
    liked_by = post.get("liked_by") or []
    bookmarked_by = post.get("bookmarked_by") or []
    return {
        "id": post["id"],
        "title": post["title"],
        "summary": post["summary"],
        "body": post["body"],
        "category": post["category"],
        "tags": post.get("tags") or [],
        "cover": post["cover"],
        "author": post["author"],
        "guild": post["guild"],
        "likes": post["likes"],
        "liked": bool(uid and uid in liked_by),
        "bookmarked": bool(uid and uid in bookmarked_by),
        "is_owner": bool(uid and post.get("author_id") == uid),
        "comments": post.get("comments") or [],
        "created_at": post["created_at"],
    }


def _serialize_blueprint(bp: dict, uid: Optional[str] = None) -> dict:
    starred_by = bp.get("starred_by") or []
    return {
        "id": bp["id"],
        "title": bp["title"],
        "category": bp["category"],
        "cover": bp["cover"],
        "summary": bp["summary"],
        "intent": bp["intent"],
        "constraints": bp["constraints"],
        "stack": bp.get("stack") or [],
        "autonomy": bp["autonomy"],
        "budget_tokens": bp["budget_tokens"],
        "waves": bp["waves"],
        "units_count": bp["units_count"],
        "stars": bp["stars"],
        "forks": bp["forks"],
        "starred": bool(uid and uid in starred_by),
        "author": bp["author"],
        "verified": bp["verified"],
    }


def _serialize_guild(g: dict, uid: Optional[str] = None) -> dict:
    joined_by = g.get("joined_by") or []
    return {
        "id": g["id"],
        "name": g["name"],
        "tagline": g["tagline"],
        "cover": g["cover"],
        "members": g["members"] + len(joined_by),
        "blueprints": g["blueprints"],
        "lead": g["lead"],
        "joined": bool(uid and uid in joined_by),
        "tags": g.get("tags") or [],
    }


class CreatePostIn(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    summary: str = Field(..., min_length=10, max_length=320)
    body: str = Field(..., min_length=10, max_length=6000)
    category: str = Field("Architecture", max_length=40)
    guild: str = Field("Distributed Systems", max_length=60)
    tags: List[str] = Field(default_factory=list)
    cover: str = Field("/images/eng-workspace-terminal.jpg", max_length=200)


class UpdatePostIn(BaseModel):
    title: Optional[str] = Field(None, min_length=4, max_length=160)
    summary: Optional[str] = Field(None, min_length=10, max_length=320)
    body: Optional[str] = Field(None, min_length=10, max_length=6000)
    category: Optional[str] = Field(None, max_length=40)
    guild: Optional[str] = Field(None, max_length=60)
    tags: Optional[List[str]] = None
    cover: Optional[str] = Field(None, max_length=200)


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
    """Public summary computed from real stored posts, blueprints, guilds, and workspace activity."""
    await _ensure_seeded()
    posts = await db.community_posts.find({}, order=("created_at", True), limit=200)
    blueprints = await db.community_blueprints.find({}, order=("created_at", True), limit=200)
    guilds = await db.community_guilds.find({}, order=("created_at", False), limit=100)
    verified_units = await db.units.count({"status": "done"})

    builders = sum(g["members"] + len(g.get("joined_by") or []) for g in guilds)
    total_forks = sum(int(b.get("forks") or 0) for b in blueprints)
    tag_counts = Counter(t for p in posts for t in (p.get("tags") or []))
    return {
        "metrics": {
            "builders": builders,
            "blueprints": len(blueprints),
            "posts": len(posts),
            "verified_merges": total_forks + verified_units,
            "active_guilds": len(guilds),
        },
        "featured_posts": [_serialize_post(p) for p in posts[:4]],
        "featured_blueprints": [_serialize_blueprint(b) for b in blueprints[:6]],
        "guilds": [_serialize_guild(g) for g in guilds],
        "fellows": _FELLOWS,
        "trending_tags": [{"tag": k, "count": v} for k, v in tag_counts.most_common(10)],
    }


@router.get("/posts")
async def list_posts(
    category: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    await _ensure_seeded()
    uid = current_user["id"]
    items = await db.community_posts.find({}, order=("created_at", True), limit=200)
    if category and category.lower() != "all":
        items = [p for p in items if p["category"].lower() == category.lower()]
    if q:
        ql = q.lower()
        items = [
            p for p in items
            if ql in p["title"].lower()
            or ql in p["summary"].lower()
            or any(ql in t.lower() for t in (p.get("tags") or []))
        ]
    return [_serialize_post(p, uid) for p in items]


@router.post("/posts", status_code=201)
async def create_post(payload: CreatePostIn, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    name = current_user.get("name") or "Operator"
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "OP"
    handle = "@" + name.lower().replace(" ", ".")
    cover = payload.cover if payload.cover.startswith("/images/") else "/images/eng-workspace-terminal.jpg"
    post = {
        "id": f"post-{uuid.uuid4().hex[:8]}",
        "title": payload.title.strip(),
        "summary": payload.summary.strip(),
        "body": payload.body.strip(),
        "category": payload.category.strip() or "Architecture",
        "tags": [t.strip() for t in payload.tags if t.strip()][:6],
        "cover": cover,
        "author": {"name": name, "role": "Community Member", "handle": handle, "initials": initials, "tone": "#14533C"},
        "author_id": current_user["id"],
        "guild": payload.guild.strip() or "Distributed Systems",
        "likes": 1,
        "liked_by": [current_user["id"]],
        "bookmarked_by": [],
        "created_at": _now_iso(),
        "comments": [],
    }
    await db.community_posts.insert(post)
    return _serialize_post(post, current_user["id"])


@router.put("/posts/{post_id}")
async def update_post(post_id: str, payload: UpdatePostIn, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    post = await db.community_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.get("author_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the author can edit this post")
    patch = {}
    if payload.title is not None:
        patch["title"] = payload.title.strip()
    if payload.summary is not None:
        patch["summary"] = payload.summary.strip()
    if payload.body is not None:
        patch["body"] = payload.body.strip()
    if payload.category is not None:
        patch["category"] = payload.category.strip() or post["category"]
    if payload.guild is not None:
        patch["guild"] = payload.guild.strip() or post["guild"]
    if payload.tags is not None:
        patch["tags"] = [t.strip() for t in payload.tags if t.strip()][:6]
    if payload.cover is not None and payload.cover.startswith("/images/"):
        patch["cover"] = payload.cover
    updated = await db.community_posts.update({"id": post_id}, patch) or {**post, **patch}
    return _serialize_post(updated, current_user["id"])


@router.delete("/posts/{post_id}")
async def delete_post(post_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    post = await db.community_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.get("author_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the author can delete this post")
    await db.community_posts.delete({"id": post_id})
    return {"deleted": True}


@router.post("/posts/{post_id}/like")
async def toggle_like(post_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    post = await db.community_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    uid = current_user["id"]
    liked_by = list(post.get("liked_by") or [])
    likes = int(post.get("likes") or 0)
    if uid in liked_by:
        liked_by.remove(uid)
        likes = max(0, likes - 1)
    else:
        liked_by.append(uid)
        likes += 1
    updated = await db.community_posts.update({"id": post_id}, {"liked_by": liked_by, "likes": likes}) or {
        **post,
        "liked_by": liked_by,
        "likes": likes,
    }
    return _serialize_post(updated, uid)


@router.post("/posts/{post_id}/bookmark")
async def toggle_bookmark(post_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    post = await db.community_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    uid = current_user["id"]
    bookmarked_by = list(post.get("bookmarked_by") or [])
    if uid in bookmarked_by:
        bookmarked_by.remove(uid)
    else:
        bookmarked_by.append(uid)
    updated = await db.community_posts.update({"id": post_id}, {"bookmarked_by": bookmarked_by}) or {
        **post,
        "bookmarked_by": bookmarked_by,
    }
    return _serialize_post(updated, uid)


@router.post("/posts/{post_id}/comments", status_code=201)
async def add_comment(post_id: str, payload: CreateCommentIn, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    post = await db.community_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    name = current_user.get("name") or "Operator"
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "OP"
    comments = list(post.get("comments") or [])
    comments.append(
        {
            "id": f"c-{uuid.uuid4().hex[:8]}",
            "author": name,
            "role": "Community Member",
            "initials": initials,
            "text": payload.text.strip(),
            "created_at": _now_iso(),
        }
    )
    updated = await db.community_posts.update({"id": post_id}, {"comments": comments}) or {**post, "comments": comments}
    return _serialize_post(updated, current_user["id"])


@router.get("/blueprints")
async def list_blueprints(
    category: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    await _ensure_seeded()
    uid = current_user["id"]
    items = await db.community_blueprints.find({}, order=("created_at", True), limit=200)
    if category and category.lower() != "all":
        items = [b for b in items if b["category"].lower() == category.lower()]
    if q:
        ql = q.lower()
        items = [
            b for b in items
            if ql in b["title"].lower()
            or ql in b["summary"].lower()
            or any(ql in s.lower() for s in (b.get("stack") or []))
        ]
    return [_serialize_blueprint(b, uid) for b in items]


@router.post("/blueprints", status_code=201)
async def publish_blueprint(payload: CreateBlueprintIn, current_user=Depends(get_current_user)):
    await _ensure_seeded()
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
        "constraints": payload.constraints.strip() or "Strict file-scope boundaries and automated Review Gate checks.",
        "stack": [s.strip() for s in payload.stack if s.strip()][:8] or ["TypeScript", "FastAPI", "PostgreSQL"],
        "autonomy": autonomy,
        "budget_tokens": payload.budget_tokens,
        "waves": payload.waves,
        "units_count": payload.units_count,
        "stars": 1,
        "forks": 0,
        "starred_by": [uid],
        "author": name,
        "author_id": uid,
        "verified": True,
        "created_at": _now_iso(),
    }
    await db.community_blueprints.insert(bp)
    return _serialize_blueprint(bp, uid)


@router.post("/blueprints/{bp_id}/star")
async def toggle_star_blueprint(bp_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    bp = await db.community_blueprints.find_one({"id": bp_id})
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    uid = current_user["id"]
    starred_by = list(bp.get("starred_by") or [])
    stars = int(bp.get("stars") or 0)
    if uid in starred_by:
        starred_by.remove(uid)
        stars = max(0, stars - 1)
    else:
        starred_by.append(uid)
        stars += 1
    updated = await db.community_blueprints.update({"id": bp_id}, {"starred_by": starred_by, "stars": stars}) or {
        **bp,
        "starred_by": starred_by,
        "stars": stars,
    }
    return _serialize_blueprint(updated, uid)


@router.post("/blueprints/{bp_id}/fork")
async def fork_blueprint(bp_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    bp = await db.community_blueprints.find_one({"id": bp_id})
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    forks = int(bp.get("forks") or 0) + 1
    updated = await db.community_blueprints.update({"id": bp_id}, {"forks": forks}) or {**bp, "forks": forks}
    return {
        "blueprint": _serialize_blueprint(updated, current_user["id"]),
        "mission_draft": {
            "title": updated["title"],
            "intent": updated["intent"],
            "constraints": updated["constraints"],
            "stack": updated["stack"],
            "autonomy": updated["autonomy"],
            "budget_tokens": updated["budget_tokens"],
        },
    }


@router.get("/guilds")
async def list_guilds(current_user=Depends(get_current_user)):
    await _ensure_seeded()
    uid = current_user["id"]
    guilds = await db.community_guilds.find({}, order=("created_at", False), limit=100)
    return {
        "guilds": [_serialize_guild(g, uid) for g in guilds],
        "fellows": _FELLOWS,
    }


@router.get("/guilds/{guild_id}")
async def get_guild_detail(guild_id: str, current_user=Depends(get_current_user)):
    await _ensure_seeded()
    uid = current_user["id"]
    g = await db.community_guilds.find_one({"id": guild_id})
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    all_posts = await db.community_posts.find({}, order=("created_at", True), limit=200)
    all_blueprints = await db.community_blueprints.find({}, order=("created_at", True), limit=200)
    tokens = {t.lower() for t in (g.get("tags") or [])} | {w.lower() for w in g["name"].split() if len(w) > 3}
    posts = [
        _serialize_post(p, uid)
        for p in all_posts
        if p["guild"].lower() in g["name"].lower()
        or g["lead"] == p["author"].get("name")
        or any(t.lower() in tokens for t in (p.get("tags") or []))
    ]
    blueprints = [
        _serialize_blueprint(b, uid)
        for b in all_blueprints
        if b["author"] == g["lead"] or any(t.lower() in tokens for t in (b.get("stack") or []))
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
    await _ensure_seeded()
    g = await db.community_guilds.find_one({"id": guild_id})
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    uid = current_user["id"]
    joined_by = list(g.get("joined_by") or [])
    if uid in joined_by:
        joined_by.remove(uid)
    else:
        joined_by.append(uid)
    updated = await db.community_guilds.update({"id": guild_id}, {"joined_by": joined_by}) or {**g, "joined_by": joined_by}
    return _serialize_guild(updated, uid)
