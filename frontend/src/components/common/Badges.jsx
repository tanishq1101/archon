import { AGENTS, LANES, PHASES, RISK, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusPill({ status, className }) {
  const s = STATUS[status] || STATUS.todo;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium", s.tint, s.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

export function PhaseBadge({ phase }) {
  const p = PHASES[phase] || PHASES.draft;
  return <span className={cn("chip shrink-0 font-medium", p.cls)}>{p.label}</span>;
}

/** Only risks that change what you do are worth a badge. */
export function RiskBadge({ risk, always = false }) {
  if (!always && risk !== "high" && risk !== "critical") return null;
  const r = RISK[risk] || RISK.medium;
  return <span className={cn("chip shrink-0", r.cls)}>{r.label} risk</span>;
}


export function AgentTag({ agent }) {
  const a = AGENTS[agent] || AGENTS["claude-code"];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-ink-3">
      <span className="h-2 w-2 rounded-full" style={{ background: a.color }} />
      {a.label}
    </span>
  );
}
