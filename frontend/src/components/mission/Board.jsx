import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Copy, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { AgentTag, LaneDot, RiskBadge } from "@/components/common/Badges";
import { AGENTS, STATUSES } from "@/lib/constants";
import { unitPrompt } from "@/lib/graph";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const VERDICT_CLS = { PASS: "bg-go text-white", FAIL: "bg-stop text-white", "NEEDS CHANGES": "bg-caution text-white" };

const NEXT_STAGE = {
  todo: { to: "in_progress", label: "Start" },
  in_progress: { to: "review", label: "Review" },
  review: { to: "done", label: "Verify" },
  done: { to: "todo", label: "Reopen" },
};

export default function Board({ units, mission, onMove, onSelect }) {
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);
  const [waveFilter, setWaveFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");

  const waves = useMemo(() => [...new Set(units.map((u) => u.wave || 1))].sort((a, b) => a - b), [units]);
  const filtered = useMemo(
    () =>
      units.filter(
        (u) =>
          (waveFilter === "all" || String(u.wave || 1) === String(waveFilter)) &&
          (agentFilter === "all" || u.agent === agentFilter),
      ),
    [units, waveFilter, agentFilter],
  );

  const copyUnitPrompt = (e, u) => {
    e.stopPropagation();
    if (!mission) return;
    navigator.clipboard.writeText(unitPrompt(u, mission)).then(() => toast.success(`${u.key} prompt copied`));
  };

  return (
    <div className="space-y-4">
      {/* Wave & Agent Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="label mr-1">Wave</span>
          {["all", ...waves].map((w) => (
            <button
              key={String(w)}
              type="button"
              onClick={() => setWaveFilter(String(w))}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-mono text-[10.5px] transition-colors",
                waveFilter === String(w) ? "bg-forest text-paper-50" : "bg-paper-100 text-ink-3 hover:text-ink",
              )}
            >
              {w === "all" ? "All" : `W${w}`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="label mr-1">Agent</span>
          {["all", ...Object.keys(AGENTS)].map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAgentFilter(a)}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-mono text-[10.5px] transition-colors",
                agentFilter === a ? "bg-sig text-white" : "bg-paper-100 text-ink-3 hover:text-ink",
              )}
            >
              {a === "all" ? "All" : AGENTS[a].short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((col) => {
          const items = filtered.filter((u) => u.status === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col.id);
              }}
              onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const unit = units.find((u) => u.id === dragId);
                setOver(null);
                setDragId(null);
                if (unit && unit.status !== col.id) onMove(unit, col.id);
              }}
              className={cn(
                "flex min-h-[300px] flex-col rounded-2xl border border-line bg-paper-100/60 p-2.5 transition-colors",
                over === col.id && "border-sig bg-sig-tint/40",
              )}
            >
              <div className="mb-2.5 flex items-center gap-2 px-2 py-1.5">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", col.dot)} />
                <span className="whitespace-nowrap font-mono text-[10.5px] font-semibold uppercase tracking-[0.11em] text-ink">{col.label}</span>
                <span className="ml-auto rounded-full bg-paper-50 px-2 py-0.5 font-mono text-[10.5px] text-ink-3 shadow-sm">
                  {String(items.length).padStart(2, "0")}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5">
                <AnimatePresence initial={false}>
                  {items.map((u) => {
                    const next = NEXT_STAGE[u.status];
                    return (
                      <motion.div
                        key={u.id}
                        layout
                        layoutId={`card-${u.id}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: dragId === u.id ? 0.4 : 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      >
                        <div
                          draggable
                          onDragStart={(e) => {
                            setDragId(u.id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragEnd={() => setDragId(null)}
                          onClick={() => onSelect(u)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && onSelect(u)}
                          className="group flex cursor-grab overflow-hidden rounded-xl border border-line bg-paper-50 shadow-card transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover active:cursor-grabbing"
                        >
                          <span className={cn("w-1 shrink-0", col.bar)} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 border-b border-line px-3 py-1.5">
                              <span className="font-mono text-[11px] font-semibold text-ink">{u.key}</span>
                              <LaneDot lane={u.lane} />
                              <span className="font-mono text-[10px] text-ink-3">W{u.wave}</span>
                              {u.blocked_by?.length > 0 && u.status !== "done" && (
                                <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-ink-3" title={`Waiting on ${u.blocked_by.join(", ")}`}>
                                  <Lock className="h-3 w-3" /> {u.blocked_by.join(",")}
                                </span>
                              )}
                              {u.ready && <span className="ml-auto rounded-full bg-go px-2 py-0.5 font-mono text-[9px] font-semibold text-white">READY</span>}
                            </div>
                            <div className="px-3 pt-2.5 text-[13.5px] font-semibold leading-5 text-ink">{u.title}</div>
                            <div className="flex items-center gap-2 px-3 pb-2.5 pt-2.5">
                              <AgentTag agent={u.agent} compact />
                              <RiskBadge risk={u.risk} />
                              <span className="ml-auto font-mono text-[10px] text-ink-3">{formatTokens(u.actual_tokens || u.est_tokens)}</span>
                            </div>
                            {u.review && (
                              <div className="flex items-center justify-between border-t border-line bg-paper-100/50 px-3 py-1.5">
                                <span className="label">Gate</span>
                                <span className={cn("rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold", VERDICT_CLS[u.review.verdict] || "bg-paper-200")}>
                                  {u.review.verdict}
                                </span>
                              </div>
                            )}
                            {/* Quick Actions Strip (works seamlessly on mobile & desktop) */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              className="flex items-center justify-between gap-1.5 border-t border-line bg-paper-100/35 px-2.5 py-1.5"
                            >
                              {mission && (
                                <button
                                  type="button"
                                  onClick={(e) => copyUnitPrompt(e, u)}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] text-ink-3 transition-colors hover:bg-paper-200 hover:text-ink"
                                  title="Copy agent prompt"
                                >
                                  <Copy className="h-3 w-3" /> Prompt
                                </button>
                              )}
                              {next && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onMove(u, next.to);
                                  }}
                                  className={cn(
                                    "ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[10px] font-medium transition-colors",
                                    next.to === "done"
                                      ? "bg-go-tint text-go hover:bg-go hover:text-white"
                                      : next.to === "todo"
                                        ? "text-ink-3 hover:bg-paper-200 hover:text-ink"
                                        : "bg-forest/10 text-forest hover:bg-forest hover:text-paper-50",
                                  )}
                                >
                                  {next.to === "done" ? <Check className="h-3 w-3" /> : next.to === "todo" ? <RotateCcw className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
                                  {next.label}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {!items.length && (
                  <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line-strong py-8 font-mono text-[10.5px] uppercase tracking-wider text-ink-4">
                    Drop units here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
