// Status values are stored as-is in the database; labels match clear engineering workflow stages.
export const STATUSES = [
  { id: "todo", label: "Queued", code: "QUE", dot: "bg-ink-4", bar: "bg-ink-4", text: "text-ink-3", tint: "bg-paper-100", stroke: "#8A9791" },
  { id: "in_progress", label: "Active", code: "RUN", dot: "bg-sig", bar: "bg-sig", text: "text-sig-deep", tint: "bg-sig-tint", stroke: "#A88346" },
  { id: "review", label: "In Review", code: "REV", dot: "bg-caution", bar: "bg-caution", text: "text-caution-deep", tint: "bg-caution-tint", stroke: "#B9801F" },
  { id: "done", label: "Verified", code: "MRG", dot: "bg-go", bar: "bg-go", text: "text-go", tint: "bg-go-tint", stroke: "#165B42" },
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
  fix: { label: "Bug Fix", code: "F", color: "#9E2A2B" },
};

export const AGENTS = {
  "claude-code": { label: "Claude Code", short: "CC" },
  codex: { label: "Codex CLI", short: "CX" },
  cursor: { label: "Cursor", short: "CU" },
  human: { label: "Engineer", short: "EN" },
};

export const PHASES = {
  draft: { label: "Draft", cls: "text-ink-3 border-line-strong bg-paper-100" },
  specced: { label: "Spec Ready", cls: "text-ink border-ink/30 bg-paper-50" },
  planned: { label: "Planned", cls: "text-caution-deep border-caution/40 bg-caution-tint" },
  executing: { label: "In Progress", cls: "text-white border-sig bg-sig" },
  shipped: { label: "Shipped", cls: "text-white border-go bg-go" },
};

export const AUTONOMY = [
  { id: "supervised", label: "Supervised", hint: "A Review Gate PASS moves the unit to In Review; an engineer approves every merge." },
  { id: "assisted", label: "Assisted", hint: "Low and medium-risk units merge on PASS; high and critical-risk units wait for sign-off." },
  { id: "autonomous", label: "Autonomous", hint: "Units merge on PASS; critical-risk and critical-path units still wait for a human." },
];

export const STACK_SUGGESTIONS = [
  "TypeScript", "Next.js", "React", "Vite", "Node.js", "FastAPI", "Python", "Go", "Rust",
  "PostgreSQL", "Supabase", "Prisma", "Redis", "Tailwind", "tRPC", "Docker", "Vercel", "AWS", "Stripe", "Clerk",
];

export const VAULT_KINDS = {
  text: "Note",
  adr: "Decision (ADR)",
  convention: "Convention",
  api: "API Contract",
  runbook: "Runbook",
  code: "Code Sample",
  url: "Reference Link",
  agents: "AGENTS.md",
};

// Clear 5-step operator workflow used consistently across Landing & Console guides
export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Ground Team Context",
    where: "Context Vault",
    to: "/app/vault",
    image: "/images/archon-vault-monolith.jpg",
    summary: "Store your ADRs, API error envelopes, tenant RLS rules, and deploy runbooks—then compile a single AGENTS.md for your repo.",
    deliverable: "Cited Vault Records + AGENTS.md",
  },
  {
    step: "02",
    title: "Define & Sharpen Intent",
    where: "New Mission",
    to: "/app/missions/new",
    image: "/images/eng-whiteboard-review.jpg",
    summary: "Write one sentence (or pick a sample preset), set stack, constraints, and token cap, and compile a falsifiable Specification Charter.",
    deliverable: "Mission Charter + Acceptance Checks",
  },
  {
    step: "03",
    title: "Plan Parallel Work Graph",
    where: "Work Graph (DAG)",
    to: "/app/missions",
    image: "/images/archon-dag-sculpture.jpg",
    summary: "Decompose the charter into 6–12 cycle-free work units grouped into parallel waves with exclusive file scopes and critical path.",
    deliverable: "Zero-Collision Multi-Wave DAG",
  },
  {
    step: "04",
    title: "Dispatch to Coding Agents",
    where: "CLI & IDE Handoff",
    to: "/app/missions",
    image: "/images/archon-agent-dispatch.jpg",
    summary: "Copy surgical prompts for Claude Code, Codex CLI, or Cursor Composer—or dispatch an entire ready wave as one markdown handoff.",
    deliverable: "Scoped Agent CLI / IDE Prompts",
  },
  {
    step: "05",
    title: "Verify at Review Gate",
    where: "Review Gate",
    to: "/app/review",
    image: "/images/archon-review-gate.jpg",
    summary: "Paste the agent's git diff. Archon verifies each criterion, scans for leaked secrets, SQLi, and scope drift, and stamps PASS or FAIL.",
    deliverable: "Stamped Verdict + Audit Log",
  },
];

// Ready-to-run mission sample presets for 1-click creation & interactive demos
export const MISSION_SAMPLE_PRESETS = [
  {
    id: "billing-export",
    badge: "FinTech · 3 Waves · 8 Units",
    title: "Multi-Tenant Billing Ledger & CSV/PDF Export",
    intent: "Build an idempotent double-entry billing ledger API with date-filtered CSV and PDF invoice exports, strict Postgres tenant RLS, and automated balance reconciliation.",
    constraints: "Integer cents only (zero floating-point math). Escape CSV formula characters (=, +, -, @). Return 401 on unauthenticated requests.",
    stack: ["TypeScript", "React", "FastAPI", "PostgreSQL", "Redis"],
    autonomy: "supervised",
    repo: "github.com/archon-collective/billing-ledger",
    budget_tokens: 1_500_000,
    useCase: "Coordinate schema, backend API, and React UI agents in parallel without breaking monetary invariants.",
    sampleWaves: [
      ["U1 · Ledger Schema & Migration (Claude Code)", "U2 · OpenAPI Billing Contract (Codex CLI)", "U3 · Tenant RLS Policy ADR (Engineer)"],
      ["U4 · Idempotent Posting Service (Claude Code)", "U5 · CSV/PDF Export Endpoint (Claude Code)", "U6 · Invoice Filter Drawer UI (Cursor)"],
      ["U7 · Wire Export Flow & Toasts (Cursor)", "U8 · Nightly Balance Reconciler (Codex CLI)"],
    ],
  },
  {
    id: "enterprise-sso",
    badge: "Security · 3 Waves · 7 Units",
    title: "Enterprise SAML 2.0 SSO & SCIM Directory Sync",
    intent: "Add Okta and Microsoft Entra ID SAML 2.0 single sign-on plus SCIM 2.0 user provisioning to our multi-tenant Next.js SaaS without disrupting existing passwordless email sign-in.",
    constraints: "Strict XML signature validation, 120s clock-skew bound, replay nonce cache, and 60-second session revocation on SCIM deprovision.",
    stack: ["TypeScript", "Next.js", "PostgreSQL", "Clerk", "Redis"],
    autonomy: "supervised",
    repo: "github.com/archon-collective/enterprise-sso",
    budget_tokens: 1_000_000,
    useCase: "Ship high-risk auth infrastructure with strict cryptographic checks and zero regression to active users.",
    sampleWaves: [
      ["U1 · SSO & SCIM Directory Schema (Claude Code)", "U2 · RFC 7644 SCIM OpenAPI Spec (Codex CLI)"],
      ["U3 · XML Signature & Replay Verifier (Claude Code)", "U4 · SCIM User/Group Sync Routes (Claude Code)", "U5 · Admin Domain Setup UI (Cursor)"],
      ["U6 · Login Domain Discovery & Callback (Cursor)", "U7 · Immutable Security Audit Logger (Codex CLI)"],
    ],
  },
  {
    id: "fastify-migration",
    badge: "Migration · 3 Waves · 6 Units",
    title: "Zero-Downtime Express to Fastify API Migration",
    intent: "Migrate 42 public REST API routes from Express to Fastify with shadow-traffic parity verification, identical JSON error envelopes, and instant canary rollback.",
    constraints: "100% status code and payload parity against recorded traffic fixtures. p95 latency under 110ms. Instant env-flag rollback.",
    stack: ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Docker"],
    autonomy: "assisted",
    repo: "github.com/archon-collective/api-gateway-v2",
    budget_tokens: 1_000_000,
    useCase: "Port dozens of production endpoints across multiple agents while proving 100% contract parity.",
    sampleWaves: [
      ["U1 · Golden Route Parity Fixtures (Codex CLI)", "U2 · Shared TypeBox Error Schemas (Codex CLI)"],
      ["U3 · Fastify Auth & Request-ID Hooks (Claude Code)", "U4 · Port Orders & Customers Routes (Claude Code)", "U5 · Latency & Parity Monitor UI (Cursor)"],
      ["U6 · Canary Router Cutover & CI Gate (Claude Code)"],
    ],
  },
  {
    id: "incident-timeline",
    badge: "Infra · 3 Waves · 8 Units",
    title: "On-Call Incident Timeline & Dead-Letter Replay",
    intent: "Build an incident command workbench that ingests HMAC-signed PagerDuty webhooks, correlates recent git deploys, compiles shift handoff notes, and replays dead-letter events.",
    constraints: "Sub-250ms timeline query p95, idempotent webhook deduplication, role-based access on private incident channels.",
    stack: ["Python", "FastAPI", "React", "PostgreSQL", "Docker"],
    autonomy: "assisted",
    repo: "github.com/archon-collective/incident-control",
    budget_tokens: 1_500_000,
    useCase: "Combine webhook ingestion, correlation workers, and an operator UI into one verifiable delivery graph.",
    sampleWaves: [
      ["U1 · Incident & Dead-Letter Schema (Claude Code)", "U2 · Webhook & Timeline OpenAPI (Codex CLI)", "U3 · HMAC & Retention Policy ADR (Engineer)"],
      ["U4 · HMAC Webhook Ingest & Deduplicator (Claude Code)", "U5 · Timeline & Replay Endpoints (Claude Code)", "U6 · Live Timeline & Handoff UI (Cursor)"],
      ["U7 · Real-Time Polling & Replay Controls (Cursor)", "U8 · Backoff Worker & JSON Telemetry (Codex CLI)"],
    ],
  },
];

// 35 distinct local product, engineering, and architectural visuals
export const EDITORIAL_GALLERY = [
  { id: "g-00a", src: "/images/archon-control-plane.jpg", title: "Archon Control Plane Diorama", category: "Orchestration", caption: "End-to-end architecture: Context Vault monolith feeding three parallel execution waves into the emerald Review Gate." },
  { id: "g-00b", src: "/images/archon-vault-monolith.jpg", title: "Context Vault Memory Stack", category: "Memory", caption: "Layered ADR slabs and brass reference tabs grounding every specification charter in real team conventions." },
  { id: "g-00c", src: "/images/archon-dag-sculpture.jpg", title: "Zero-Collision DAG Topology", category: "Systems", caption: "Parallel flight-strip work units linked by orthogonal dependency rails with zero overlapping file paths." },
  { id: "g-00d", src: "/images/archon-review-gate.jpg", title: "Optical Diff Review Gate", category: "Verification", caption: "Automated verification gate holding flagged diffs while passing verified units cleanly to merge." },
  { id: "g-00e", src: "/images/archon-agent-dispatch.jpg", title: "Multi-Agent Architect Workstation", category: "Workspaces", caption: "Parallel agent terminal sessions running alongside the live dependency work graph." },
  { id: "g-00f", src: "/images/study-atrium-courtyard.jpg", title: "Institutional Courtyard Skybridge", category: "Architecture", caption: "Travertine stone colonnade and inlaid forest marble connecting engineering studios." },
  { id: "g-01", src: "/images/eng-workspace-terminal.jpg", title: "Dual-Screen Agent Workbench", category: "Workspaces", caption: "Reviewing unified diffs alongside live dependency graphs in natural north light." },
  { id: "g-02", src: "/images/eng-whiteboard-review.jpg", title: "Architecture Whiteboard Session", category: "Architecture", caption: "Mapping service boundaries and data contracts before splitting work into agent waves." },
  { id: "g-03", src: "/images/eng-server-racks.jpg", title: "Isolated Verification Cluster", category: "Infrastructure", caption: "Dedicated build and test runners executing unit verification suites cleanly." },
  { id: "g-04", src: "/images/hero-atrium.jpg", title: "Zurich Engineering Atrium", category: "Architecture", caption: "Travertine stone and forest marble inside the Archon engineering workspace." },
  { id: "g-05", src: "/images/fund-boardroom.jpg", title: "Technical Review Room", category: "Governance", caption: "Where engineering leads review architecture decisions and release gates." },
  { id: "g-06", src: "/images/compute-sanctuary.jpg", title: "Glass-Enclosed Compute Hall", category: "Infrastructure", caption: "Quiet, acoustically isolated infrastructure backing parallel CI checks." },
  { id: "g-07", src: "/images/orchestration-studio.jpg", title: "Dispatch Desk Setup", category: "Workspaces", caption: "Calm studio environment built for tracking multi-agent runs without clutter." },
  { id: "g-08", src: "/images/glass-pavilion.jpg", title: "Evening Glass Pavilion", category: "Community", caption: "Community residency pavilion where builders host monthly engineering workshops." },
  { id: "g-09", src: "/images/blueprint-distributed.jpg", title: "Parallel Stream Routing", category: "Systems", caption: "Visualizing independent execution streams converging cleanly on a shared release." },
  { id: "g-10", src: "/images/blueprint-security.jpg", title: "Precision Mechanical Gate", category: "Verification", caption: "Built around strict tolerances: code only advances when every check passes." },
  { id: "g-11", src: "/images/blueprint-ledger.jpg", title: "Stepped Ledger Geometry", category: "Financial", caption: "Layered stone and bronze geometry inspired by immutable double-entry ledgers." },
  { id: "g-12", src: "/images/blueprint-knowledge.jpg", title: "Bound Context Archive", category: "Memory", caption: "Structured architecture records that keep every agent grounded in team standards." },
  { id: "g-13", src: "/images/blueprint-swarm.jpg", title: "Converging Walkways", category: "Orchestration", caption: "Separate paths moving forward in parallel without crossing or colliding." },
  { id: "g-14", src: "/images/study-travertine-light.jpg", title: "Morning Light on Limestone", category: "Studio", caption: "Clean shadow lines across honed travertine walls in the morning studio." },
  { id: "g-15", src: "/images/study-emerald-marble.jpg", title: "Forest Marble & Bronze", category: "Studio", caption: "Deep green stone paired with warm brushed brass architectural seams." },
  { id: "g-16", src: "/images/study-walnut-library.jpg", title: "Walnut Reference Library", category: "Governance", caption: "Long-term technical memos, playbooks, and post-mortems kept in one archive." },
  { id: "g-17", src: "/images/study-pine-window.jpg", title: "Quiet Reading Window", category: "Community", caption: "Uninterrupted focus spaces designed for deep system design work." },
  { id: "g-18", src: "/images/study-fluted-glass.jpg", title: "Fluted Glass Partition", category: "Infrastructure", caption: "Clear separation between isolated agent sandboxes and production branches." },
  { id: "g-19", src: "/images/study-vault-corridor.jpg", title: "Archive Corridor", category: "Studio", caption: "Monochrome architectural study of the long verification hallway." },
  { id: "g-20", src: "/images/study-node-display.jpg", title: "Graph Topology Monitor", category: "Workspaces", caption: "Live dependency tracking displayed with minimal visual noise." },
  { id: "g-21", src: "/images/study-brass-caliper.jpg", title: "Measurement Instruments", category: "Verification", caption: "Exact measurement tools reflecting deterministic verification checks." },
  { id: "g-22", src: "/images/study-water-reflection.jpg", title: "Courtyard Reflection Pool", category: "Community", caption: "Balanced symmetry between written specifications and shipped code." },
  { id: "g-23", src: "/images/study-dusk-canopy.jpg", title: "Dusk Courtyard Canopy", category: "Community", caption: "Evening calm outside the engineering workshop studio." },
  { id: "g-24", src: "/images/study-prism-refraction.jpg", title: "Prism Decomposition", category: "Systems", caption: "Breaking one large objective into clean, testable parallel tasks." },
  { id: "g-25", src: "/images/study-horology-gears.jpg", title: "Watchmaker Escapement", category: "Verification", caption: "Each mechanical step locks only after the previous check clears." },
  { id: "g-26", src: "/images/study-bronze-inlay.jpg", title: "Bronze Seam Detail", category: "Financial", caption: "Close architectural detail of stepped stone and inlaid bronze joints." },
  { id: "g-27", src: "/images/study-zurich-stacks.jpg", title: "Technical Reference Stacks", category: "Memory", caption: "Indexed engineering standards that back every cited answer in the Vault." },
  { id: "g-28", src: "/images/study-moss-pavilion.jpg", title: "Garden Courtyard", category: "Orchestration", caption: "Steady balance between automated agent speed and human engineering oversight." },
  { id: "g-29", src: "/images/study-monograph-arch.jpg", title: "Skylight Colonnade", category: "Architecture", caption: "Natural daylight across the main dispatch hall." },
];

export const SHOWCASE_VIDEOS = {
  hero: {
    src: "/videos/hero-showcase.mp4",
    poster: "/images/archon-control-plane.jpg",
    title: "Archon End-to-End System Walkthrough",
    caption: "Live 4-stage flow: Context Vault -> Specification Charter -> Parallel Work Graph -> Deterministic Review Gate.",
    duration: "0:20",
  },
  architecture: {
    src: "/videos/architecture-reel.mp4",
    poster: "/images/archon-dag-sculpture.jpg",
    title: "Vault, Parallel DAG & Review Gate",
    caption: "How Archon plans collision-free agent waves and verifies every diff before merge.",
    duration: "0:12",
  },
  community: {
    src: "/videos/community-reel.mp4",
    poster: "/images/archon-agent-dispatch.jpg",
    title: "Inside the Engineering Collective",
    caption: "Battle-tested blueprints, production post-mortems, and domain working groups.",
    duration: "0:10",
  },
  sidebar: {
    src: "/videos/sidebar-pulse.mp4",
    poster: "/images/archon-review-gate.jpg",
    title: "Platform Overview",
    caption: "Quick tour of missions, waves, and verification.",
    duration: "0:08",
  },
};
