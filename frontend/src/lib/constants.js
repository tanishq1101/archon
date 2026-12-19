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

// 29 distinct local editorial & engineering studio photographs (no duplicates across cards)
export const EDITORIAL_GALLERY = [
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
    poster: "/images/eng-workspace-terminal.jpg",
    title: "Archon Platform Walkthrough",
    caption: "From a single sentence of intent to verified, merged code across parallel agents.",
    duration: "0:14",
  },
  architecture: {
    src: "/videos/architecture-reel.mp4",
    poster: "/images/eng-whiteboard-review.jpg",
    title: "Spec, Work Graph & Review Gate",
    caption: "How Archon plans dependency-safe waves and checks every diff before merge.",
    duration: "0:14",
  },
  community: {
    src: "/videos/community-reel.mp4",
    poster: "/images/eng-server-racks.jpg",
    title: "Inside the Engineering Community",
    caption: "Real post-mortems, reusable team templates, and domain working groups.",
    duration: "0:14",
  },
  sidebar: {
    src: "/videos/sidebar-pulse.mp4",
    poster: "/images/compute-sanctuary.jpg",
    title: "Platform Overview Reel",
    caption: "Quick tour of missions, waves, and verification.",
    duration: "0:10",
  },
};
