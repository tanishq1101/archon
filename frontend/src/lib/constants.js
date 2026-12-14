// Status values are stored as-is in the database; labels are the product vocabulary.
// bar: the strip's bay colour, tint: background wash, stroke: hex for SVG.
export const STATUSES = [
  { id: "todo", label: "Queued", code: "QUE", dot: "bg-ink-4", bar: "bg-ink-4", text: "text-ink-3", tint: "bg-paper-200", stroke: "#9B988D" },
  { id: "in_progress", label: "Running", code: "RUN", dot: "bg-sig", bar: "bg-sig", text: "text-sig-deep", tint: "bg-sig-tint", stroke: "#FF4F00" },
  { id: "review", label: "In review", code: "REV", dot: "bg-caution", bar: "bg-caution", text: "text-caution-deep", tint: "bg-caution-tint", stroke: "#E5A900" },
  { id: "done", label: "Merged", code: "MRG", dot: "bg-go", bar: "bg-go", text: "text-go", tint: "bg-go-tint", stroke: "#1E7A4C" },
];
export const STATUS = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

export const RISK = {
  low: { label: "Low", cls: "text-ink-3 border-line-strong" },
  medium: { label: "Med", cls: "text-ink border-ink/40" },
  high: { label: "High", cls: "text-caution-deep border-caution bg-caution-tint" },
  critical: { label: "Crit", cls: "text-white border-stop bg-stop" },
};

export const LANES = {
  build: { label: "Build", code: "B", color: "#151513" },
  infra: { label: "Infra", code: "I", color: "#6A685F" },
  spike: { label: "Spike", code: "S", color: "#E5A900" },
  fix: { label: "Fix", code: "F", color: "#FF4F00" },
};

export const AGENTS = {
  "claude-code": { label: "Claude Code", short: "CC" },
  codex: { label: "Codex", short: "CX" },
  cursor: { label: "Cursor", short: "CU" },
  human: { label: "Human", short: "HU" },
};

export const PHASES = {
  draft: { label: "Draft", cls: "text-ink-3 border-line-strong" },
  specced: { label: "Spec ready", cls: "text-ink border-ink" },
  planned: { label: "Planned", cls: "text-caution-deep border-caution bg-caution-tint" },
  executing: { label: "Executing", cls: "text-white border-sig bg-sig" },
  shipped: { label: "Shipped", cls: "text-white border-go bg-go" },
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
