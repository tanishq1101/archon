import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock } from "lucide-react";
import { AgentTag, LaneDot, RiskBadge } from "@/components/common/Badges";
import { STATUSES } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const VERDICT_CLS = { PASS: "bg-go text-white", FAIL: "bg-stop text-white", "NEEDS CHANGES": "bg-caution text-white" };

export default function Board({ units, onMove, onSelect }) {
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((col) => {
        const items = units.filter((u) => u.status === col.id);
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
              <span className={cn("h-2 w-2 rounded-full", col.dot)} />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">{col.label}</span>
              <span className="ml-auto rounded-full bg-paper-50 px-2 py-0.5 font-mono text-[10.5px] text-ink-3 shadow-sm">
                {String(items.length).padStart(2, "0")}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2.5">
              <AnimatePresence initial={false}>
                {items.map((u) => (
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
                      className="flex cursor-grab overflow-hidden rounded-xl border border-line bg-paper-50 shadow-card transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover active:cursor-grabbing"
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
                        <div className="flex items-center gap-2 px-3 pb-2.5 pt-3">
                          <AgentTag agent={u.agent} compact />
                          <RiskBadge risk={u.risk} />
                          <span className="ml-auto font-mono text-[10px] text-ink-3">{formatTokens(u.est_tokens)}</span>
                        </div>
                        {u.review && (
                          <div className="flex items-center justify-between border-t border-line bg-paper-100/50 px-3 py-1.5">
                            <span className="label">Gate</span>
                            <span className={cn("rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold", VERDICT_CLS[u.review.verdict] || "bg-paper-200")}>
                              {u.review.verdict}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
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
  );
}
