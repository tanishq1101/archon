import { AGENTS, LANES, PHASES, RISK, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusPill({ status, className }) {
  const s = STATUS[status] || STATUS.todo;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider", s.tint, s.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot, status === "in_progress" && "animate-pulse")} />
      {s.label}
    </span>
  );
}

export function PhaseBadge({ phase }) {
  const p = PHASES[phase] || PHASES.draft;
  return <span className={cn("chip font-medium uppercase tracking-wider", p.cls)}>{p.label}</span>;
}

export function RiskBadge({ risk }) {
  const r = RISK[risk] || RISK.medium;
  return <span className={cn("chip uppercase", r.cls)}>{r.label}</span>;
}

export function LaneDot({ lane, withLabel = false }) {
  const l = LANES[lane] || LANES.build;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
      <span className="grid h-4 w-4 place-items-center rounded-full text-[9px] font-semibold text-white" style={{ background: l.color }}>
        {l.code}
      </span>
      {withLabel && l.label}
    </span>
  );
}

export function AgentTag({ agent, compact = false }) {
  const a = AGENTS[agent] || AGENTS["claude-code"];
  return (
    <span className="inline-flex items-center overflow-hidden rounded-full border border-line-strong bg-paper-50 font-mono text-[10.5px] text-ink-2">
      <span className="bg-forest px-1.5 py-0.5 font-semibold text-paper-50">{a.short}</span>
      {!compact && <span className="px-2">{a.label}</span>}
    </span>
  );
}
