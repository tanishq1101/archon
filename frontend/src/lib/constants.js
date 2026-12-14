// Status values are stored as-is in the database; labels are the product vocabulary.
export const STATUSES = [
  { id: "todo", label: "Queued", dot: "bg-fog-3", text: "text-fog-2", ring: "border-white/10" },
  { id: "in_progress", label: "Running", dot: "bg-signal animate-pulse", text: "text-signal", ring: "border-signal/30" },
  { id: "review", label: "In review", dot: "bg-amber", text: "text-amber", ring: "border-amber/30" },
  { id: "done", label: "Merged", dot: "bg-ion", text: "text-ion", ring: "border-ion/30" },
];
export const STATUS = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

export const RISK = {
  low: { label: "Low", cls: "text-fog-3 border-white/10" },
  medium: { label: "Medium", cls: "text-signal border-signal/25" },
  high: { label: "High", cls: "text-amber border-amber/30" },
  critical: { label: "Critical", cls: "text-ember border-ember/40" },
};

export const LANES = {
  build: { label: "Build", color: "#7AA2FF" },
  infra: { label: "Infra", color: "#5EE6D0" },
  spike: { label: "Spike", color: "#FFB547" },
  fix: { label: "Fix", color: "#FF6A3D" },
};

export const AGENTS = {
  "claude-code": { label: "Claude Code", short: "CC" },
  codex: { label: "Codex", short: "CX" },
  cursor: { label: "Cursor", short: "CU" },
  human: { label: "Human", short: "HU" },
};

export const PHASES = {
  draft: { label: "Draft", cls: "text-fog-3 border-white/10" },
  specced: { label: "Spec ready", cls: "text-signal border-signal/30" },
  planned: { label: "Planned", cls: "text-amber border-amber/30" },
  executing: { label: "Executing", cls: "text-ember-soft border-ember/40" },
  shipped: { label: "Shipped", cls: "text-ion border-ion/30" },
};

export const AUTONOMY = [
  { id: "supervised", label: "Supervised", hint: "Agents propose PRs; every merge needs a human." },
  { id: "assisted", label: "Assisted", hint: "Low-risk units auto-merge after a PASS review." },
  { id: "autonomous", label: "Autonomous", hint: "Agents merge on PASS; humans handle high-risk units." },
];

export const STACK_SUGGESTIONS = [
  "TypeScript", "Next.js", "React", "Vite", "Node.js", "FastAPI", "Python", "Go", "Rust",
  "PostgreSQL", "Supabase", "Prisma", "Redis", "Tailwind", "tRPC", "Docker", "Vercel", "AWS", "Stripe", "Clerk",
];

export const VAULT_KINDS = {
  text: "Note",
  adr: "Decision (ADR)",
  convention: "Convention",
  api: "API reference",
  runbook: "Runbook",
  code: "Code",
  url: "Link",
  agents: "AGENTS.md",
};
