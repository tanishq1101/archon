// Status values are stored as-is in the database; labels match clear engineering workflow stages.
export const STATUSES = [
  { id: "todo", label: "Queued", code: "QUE", dot: "bg-ink-4", bar: "bg-ink-4", text: "text-ink-3", tint: "bg-paper-100", stroke: "#8A9791" },
  { id: "in_progress", label: "Running", code: "RUN", dot: "bg-sig", bar: "bg-sig", text: "text-sig-deep", tint: "bg-sig-tint", stroke: "#A88346" },
  { id: "review", label: "In review", code: "REV", dot: "bg-caution", bar: "bg-caution", text: "text-caution-deep", tint: "bg-caution-tint", stroke: "#B9801F" },
  { id: "done", label: "Done", code: "MRG", dot: "bg-go", bar: "bg-go", text: "text-go", tint: "bg-go-tint", stroke: "#165B42" },
];
export const STATUS = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

export const RISK = {
  low: { label: "Low", cls: "text-ink-3 border-line-strong bg-paper-100" },
  medium: { label: "Medium", cls: "text-ink border-ink/25 bg-paper-50" },
  high: { label: "High", cls: "text-caution-deep border-caution/40 bg-caution-tint" },
  critical: { label: "Critical", cls: "text-white border-stop bg-stop" },
};

export const LANES = {
  build: { label: "Build", code: "B", color: "#0D1915" },
  infra: { label: "Infra", code: "I", color: "#5C6B64" },
  spike: { label: "Research", code: "R", color: "#A88346" },
  fix: { label: "Bug fix", code: "F", color: "#9E2A2B" },
};

export const AGENTS = {
  "claude-code": { label: "Claude Code", color: "#A88346" },
  codex: { label: "Codex CLI", color: "#0D1915" },
  cursor: { label: "Cursor", color: "#3E6C8F" },
  human: { label: "Engineer", color: "#8A9791" },
};

export const PHASES = {
  draft: { label: "Draft", cls: "text-ink-3 border-line-strong bg-paper-100" },
  specced: { label: "Spec ready", cls: "text-ink border-ink/30 bg-paper-50" },
  planned: { label: "Planned", cls: "text-caution-deep border-caution/40 bg-caution-tint" },
  executing: { label: "In progress", cls: "text-white border-sig bg-sig" },
  shipped: { label: "Shipped", cls: "text-white border-go bg-go" },
};

export const AUTONOMY = [
  { id: "supervised", label: "Supervised", hint: "You approve every unit, even after it passes review." },
  { id: "assisted", label: "Assisted", hint: "Low and medium risk units finish when they pass. You approve the rest." },
  { id: "autonomous", label: "Autonomous", hint: "Units finish when they pass. You approve critical ones and those on the longest chain." },
];

export const STACK_SUGGESTIONS = [
  "TypeScript", "Next.js", "React", "Vite", "Node.js", "FastAPI", "Python", "Go", "Rust",
  "PostgreSQL", "Supabase", "Prisma", "Redis", "Tailwind", "tRPC", "Docker", "Vercel", "AWS", "Stripe", "Clerk",
];

export const BLUEPRINT_CATEGORIES = [
  "Distributed Systems",
  "Financial Systems",
  "Security & Auth",
  "Infrastructure",
  "Search & AI",
  "Frontend Systems",
  "Data Engineering",
];

export const VAULT_KINDS = {
  text: "Note",
  adr: "Decision",
  convention: "Convention",
  api: "API contract",
  runbook: "Runbook",
  code: "Code sample",
  url: "Link",
  agents: "AGENTS.md",
};

// Sample missions: first 4 shown on the landing page; all available on /blueprints and New Mission.
export const MISSION_SAMPLES = [
  {
    id: "billing-export",
    short: "Billing export",
    category: "Financial Systems",
    cover: "/images/blueprint-ledger.jpg",
    title: "Billing ledger with CSV and PDF export",
    intent: "Build a double-entry billing ledger API, with CSV and PDF invoice exports filtered by date.",
    constraints:
      "Store money as integer cents. Escape CSV formula characters (=, +, -, @). Posting the same transaction twice must not double it. One tenant can never read another's rows. Signed-out requests get a 401.",
    stack: ["TypeScript", "React", "FastAPI", "PostgreSQL", "Redis"],
    autonomy: "supervised",
    budget_tokens: 1_500_000,
    waves: [
      [["Ledger tables and migration", "Claude Code"], ["Billing API contract", "Codex CLI"], ["Tenant access rules", "Engineer"]],
      [["Posting service", "Claude Code"], ["CSV and PDF export", "Claude Code"], ["Invoice filter screen", "Cursor"]],
      [["Connect the export screen", "Cursor"], ["Nightly balance check", "Codex CLI"]],
    ],
  },
  {
    id: "enterprise-sso",
    short: "Company sign-in",
    category: "Security & Auth",
    cover: "/images/blueprint-security.jpg",
    title: "SAML sign-in and user sync",
    intent: "Let companies sign in with Okta or Microsoft Entra ID and sync their users, without breaking email sign-in.",
    constraints:
      "Use SAML 2.0 and SCIM 2.0. Verify every XML signature. Allow at most 120 seconds of clock skew. Reject replayed logins. End a removed user's sessions within 60 seconds.",
    stack: ["TypeScript", "Next.js", "PostgreSQL", "Clerk", "Redis"],
    autonomy: "supervised",
    budget_tokens: 1_000_000,
    waves: [
      [["Directory tables", "Claude Code"], ["User sync API contract", "Codex CLI"]],
      [["Signature and replay checks", "Claude Code"], ["User and group sync", "Claude Code"], ["Domain setup screen", "Cursor"]],
      [["Sign-in callback", "Cursor"], ["Security audit log", "Codex CLI"]],
    ],
  },
  {
    id: "fastify-migration",
    short: "Framework migration",
    category: "Distributed Systems",
    cover: "/images/blueprint-distributed.jpg",
    title: "Move an API from Express to Fastify",
    intent: "Move 42 public API routes from Express to Fastify, with the same responses and an instant way back.",
    constraints:
      "Status codes and bodies must match recorded traffic. Keep p95 latency under 110 ms. One environment flag must roll everything back.",
    stack: ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Docker"],
    autonomy: "assisted",
    budget_tokens: 1_000_000,
    waves: [
      [["Recorded route fixtures", "Codex CLI"], ["Shared error schemas", "Codex CLI"]],
      [["Sign-in and request ID hooks", "Claude Code"], ["Orders and customers routes", "Claude Code"], ["Latency monitor", "Cursor"]],
      [["Cutover switch and CI check", "Claude Code"]],
    ],
  },
  {
    id: "incident-timeline",
    short: "Incident timeline",
    category: "Infrastructure",
    cover: "/images/eng-server-racks.jpg",
    title: "On-call incident timeline",
    intent: "Build an incident timeline that takes in PagerDuty alerts, matches them to recent deploys and drafts the shift handoff.",
    constraints:
      "Verify the signature on every webhook. Handle a repeated alert once. Load the timeline in under 250 ms at p95. Only members can open a private incident.",
    stack: ["Python", "FastAPI", "React", "PostgreSQL", "Docker"],
    autonomy: "assisted",
    budget_tokens: 1_500_000,
    waves: [
      [["Incident tables", "Claude Code"], ["Webhook API contract", "Codex CLI"], ["Retention policy", "Engineer"]],
      [["Alert intake", "Claude Code"], ["Timeline and replay API", "Claude Code"], ["Timeline screen", "Cursor"]],
      [["Live updates", "Cursor"], ["Retry worker", "Codex CLI"]],
    ],
  },
  {
    id: "vault-retrieval",
    short: "Docs search",
    category: "Search & AI",
    cover: "/images/blueprint-knowledge.jpg",
    title: "Hybrid BM25 & vector documentation search",
    intent: "Index internal runbooks and ADRs with fast keyword + semantic search, inline citations, and zero cross-tenant leakage.",
    constraints:
      "Every answer must cite source document IDs. Filter by tenant_id before ranking. Query latency under 180 ms at p95.",
    stack: ["Python", "FastAPI", "PostgreSQL", "React", "Tailwind"],
    autonomy: "assisted",
    budget_tokens: 1_250_000,
    waves: [
      [["Document chunk schema", "Claude Code"], ["Search API contract", "Codex CLI"]],
      [["BM25 & vector ranker", "Claude Code"], ["Citation highlighter UI", "Cursor"]],
      [["Tenant isolation test suite", "Codex CLI"], ["Reindex CLI worker", "Claude Code"]],
    ],
  },
  {
    id: "multi-agent-ci",
    short: "Diff review bot",
    category: "Distributed Systems",
    cover: "/images/blueprint-swarm.jpg",
    title: "Automated pull-request verification runner",
    intent: "Run policy checks, secret scanning, and spec-acceptance verification on every pull request with concise inline annotations.",
    constraints:
      "Never store raw repository archives. Complete deterministic checks under 5 seconds. Fail closed on missing webhook signatures.",
    stack: ["TypeScript", "Node.js", "Docker", "PostgreSQL", "Redis"],
    autonomy: "supervised",
    budget_tokens: 1_000_000,
    waves: [
      [["Webhook verifier & queue", "Claude Code"], ["Check-run payload schema", "Codex CLI"]],
      [["Secret & SQL scanner", "Claude Code"], ["Annotation publisher", "Claude Code"], ["Status dashboard", "Cursor"]],
      [["Replay & rate-limit tests", "Codex CLI"]],
    ],
  },
];
