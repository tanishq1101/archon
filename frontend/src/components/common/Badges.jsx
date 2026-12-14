import { AGENTS, LANES, PHASES, RISK, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusPill({ status, className }) {
  const s = STATUS[status] || STATUS.todo;
  return (
    <span className={cn("chip", s.ring, s.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

export function PhaseBadge({ phase }) {
  const p = PHASES[phase] || PHASES.draft;
  return <span className={cn("chip", p.cls)}>{p.label}</span>;
}

export function RiskBadge({ risk }) {
  const r = RISK[risk] || RISK.medium;
  return <span className={cn("chip", r.cls)}>{r.label} risk</span>;
}

export function LaneDot({ lane, withLabel = false }) {
  const l = LANES[lane] || LANES.build;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-fog-3">
      <span className="h-2 w-2 rounded-[3px]" style={{ background: l.color, boxShadow: `0 0 10px ${l.color}66` }} />
      {withLabel && l.label}
    </span>
  );
}

export function AgentTag({ agent, compact = false }) {
  const a = AGENTS[agent] || AGENTS["claude-code"];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10.5px] text-fog-2">
      <span className="grid h-3.5 w-3.5 place-items-center rounded-[4px] bg-white/10 text-[8px] font-bold text-fog">{a.short[0]}</span>
      {compact ? a.short : a.label}
    </span>
  );
}
