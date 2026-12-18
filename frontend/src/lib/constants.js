// Status values are stored as-is in the database; labels are the institutional product vocabulary.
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
  fix: { label: "Remediation", code: "F", color: "#9E2A2B" },
};

export const AGENTS = {
  "claude-code": { label: "Claude Code", short: "CC" },
  codex: { label: "Codex CLI", short: "CX" },
  cursor: { label: "Cursor", short: "CU" },
  human: { label: "Principal", short: "PR" },
};

export const PHASES = {
  draft: { label: "Draft", cls: "text-ink-3 border-line-strong bg-paper-100" },
  specced: { label: "Spec Ready", cls: "text-ink border-ink/30 bg-paper-50" },
  planned: { label: "Planned", cls: "text-caution-deep border-caution/40 bg-caution-tint" },
  executing: { label: "Executing", cls: "text-white border-sig bg-sig" },
  shipped: { label: "Verified", cls: "text-white border-go bg-go" },
};

export const AUTONOMY = [
  { id: "supervised", label: "Supervised", hint: "Agents draft changes; every merge requires principal sign-off." },
  { id: "assisted", label: "Assisted", hint: "Low-risk units auto-merge after passing deterministic review." },
  { id: "autonomous", label: "Autonomous", hint: "Agents merge on PASS; principals govern high-risk paths." },
];

export const STACK_SUGGESTIONS = [
  "TypeScript", "Next.js", "React", "Vite", "Node.js", "FastAPI", "Python", "Go", "Rust",
  "PostgreSQL", "Supabase", "Prisma", "Redis", "Tailwind", "tRPC", "Docker", "Vercel", "AWS", "Stripe", "Clerk",
];

export const VAULT_KINDS = {
  text: "Note",
  adr: "Decision (ADR)",
  convention: "Convention",
  api: "API Reference",
  runbook: "Runbook",
  code: "Code",
  url: "Link",
  agents: "AGENTS.md",
};

// Curated editorial visual library (26 bespoke local photographs + 4 HD showcase reels)
export const EDITORIAL_GALLERY = [
  { id: "g-01", src: "/images/hero-atrium.jpg", title: "Zurich Research Atrium", category: "Architecture", caption: "Travertine stone & deep green marble — sovereign engineering headquarters." },
  { id: "g-02", src: "/images/fund-boardroom.jpg", title: "Investment & Architecture Council", category: "Governance", caption: "Where principal architects ratify system invariants and ADRs." },
  { id: "g-03", src: "/images/compute-sanctuary.jpg", title: "Anodized Compute Sanctuary", category: "Infrastructure", caption: "Fluted architectural glass enclosing deterministic verification clusters." },
  { id: "g-04", src: "/images/orchestration-studio.jpg", title: "Principal Orchestration Desk", category: "Workspaces", caption: "Live DAG topology, brass precision calipers, and calm north daylight." },
  { id: "g-05", src: "/images/glass-pavilion.jpg", title: "Botanical Dusk Pavilion", category: "Collective", caption: "Evening reflection pool at the Archon Fellows residency campus." },
  { id: "g-06", src: "/images/blueprint-distributed.jpg", title: "Optical Refraction Mesh", category: "Systems", caption: "Parallel wave decomposition across orthogonal execution streams." },
  { id: "g-07", src: "/images/blueprint-security.jpg", title: "Horology Security Gate", category: "Verification", caption: "Swiss-machined mechanical precision as metaphor for zero-trust diff checks." },
  { id: "g-08", src: "/images/blueprint-ledger.jpg", title: "Limestone & Bronze Ledger", category: "Financial", caption: "Layered architectural immutability for double-entry transactional systems." },
  { id: "g-09", src: "/images/blueprint-knowledge.jpg", title: "Institutional Context Vault", category: "Memory", caption: "Bound architectural records powering live AGENTS.md compilation." },
  { id: "g-10", src: "/images/blueprint-swarm.jpg", title: "Convergent Wave Courtyard", category: "Orchestration", caption: "Multiple independent stone paths meeting without collision." },
  { id: "g-11", src: "/images/study-travertine-light.jpg", title: "Morning Shadow Study I", category: "Monograph", caption: "Directional clarity across honed travertine geometry." },
  { id: "g-12", src: "/images/study-emerald-marble.jpg", title: "Verde Marble Reflections", category: "Monograph", caption: "Deep botanical stone inlaid with brushed bronze seams." },
  { id: "g-13", src: "/images/study-walnut-library.jpg", title: "Smoked Walnut Archive", category: "Governance", caption: "Curated playbooks, charters, and long-horizon design memos." },
  { id: "g-14", src: "/images/study-pine-window.jpg", title: "Alpine Mist Perspective", category: "Residency", caption: "Quiet focus environments built for long-horizon systems work." },
  { id: "g-15", src: "/images/study-fluted-glass.jpg", title: "Fluted Optical Diffusion", category: "Infrastructure", caption: "Layered transparency separating agent sandboxes from production." },
  { id: "g-16", src: "/images/study-vault-corridor.jpg", title: "Archival Corridor Study", category: "Monograph", caption: "Silver-gelatin tonal study of the verification gallery." },
  { id: "g-17", src: "/images/study-node-display.jpg", title: "Topological Graph Canvas", category: "Workspaces", caption: "Live dependency resolution rendered with optical calm." },
  { id: "g-18", src: "/images/study-brass-caliper.jpg", title: "Instruments of Precision", category: "Craft", caption: "Tactile measurement tools for deterministic software delivery." },
  { id: "g-19", src: "/images/study-water-reflection.jpg", title: "Still Water Parity", category: "Collective", caption: "Zero-drift symmetry between specification and merged code." },
  { id: "g-20", src: "/images/study-dusk-canopy.jpg", title: "Canopy & Glass Frame", category: "Residency", caption: "Organic serenity paired with structural engineering discipline." },
  { id: "g-21", src: "/images/study-prism-refraction.jpg", title: "Spectral Decomposition", category: "Systems", caption: "Single intent refracted into discrete, testable execution units." },
  { id: "g-22", src: "/images/study-horology-gears.jpg", title: "Caliber Escapement", category: "Verification", caption: "Every gear locks into place only when tolerances pass." },
  { id: "g-23", src: "/images/study-bronze-inlay.jpg", title: "Bronze Seam Monograph", category: "Financial", caption: "Archival monochrome plate of stepped architectural planes." },
  { id: "g-24", src: "/images/study-zurich-stacks.jpg", title: "Reference Folio Stacks", category: "Memory", caption: "Grounded citation retrieval with verbatim provenance." },
  { id: "g-25", src: "/images/study-moss-pavilion.jpg", title: "Moss Garden Equilibrium", category: "Orchestration", caption: "Balanced autonomy between human principals and coding agents." },
  { id: "g-26", src: "/images/study-monograph-arch.jpg", title: "Skylight Colonnade", category: "Monograph", caption: "Structural light over the central dispatch hall." },
];

export const SHOWCASE_VIDEOS = {
  hero: { src: "/videos/hero-showcase.mp4", poster: "/images/hero-atrium.jpg", title: "The Institutional Agentic Platform", duration: "0:14" },
  architecture: { src: "/videos/architecture-reel.mp4", poster: "/images/orchestration-studio.jpg", title: "Spec, Work Graph & Review Gate", duration: "0:14" },
  community: { src: "/videos/community-reel.mp4", poster: "/images/fund-boardroom.jpg", title: "Inside the Archon Engineering Collective", duration: "0:14" },
  sidebar: { src: "/videos/sidebar-pulse.mp4", poster: "/images/compute-sanctuary.jpg", title: "Live Collective Dispatch", duration: "0:10" },
};
