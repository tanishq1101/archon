import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock } from "lucide-react";
import { AgentTag, LaneDot, RiskBadge } from "@/components/common/Badges";
import { STATUSES } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const VERDICT_CLS = { PASS: "bg-go text-white", FAIL: "bg-stop text-white", "NEEDS CHANGES": "bg-caution text-ink" };

/** Dispatch board: four bays, units as flight strips that can be dragged between them. */
export default function Board({ units, onMove, onSelect }) {
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  return (
    <div className="grid border border-ink bg-paper-50 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((col, ci) => {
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
              "flex min-h-[260px] flex-col border-ink transition-colors",
              ci > 0 && "border-t md:border-t-0",
              ci % 2 === 1 && "md:border-l",
              ci >= 2 && "md:border-t xl:border-t-0",
              ci > 0 && "xl:border-l",
              over === col.id && "bg-sig-tint/50",
            )}
          >
            <div className="flex items-center gap-2 border-b border-ink px-3 py-2">
              <span className={cn("h-2.5 w-2.5", col.dot)} />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">{col.label}</span>
              <span className="ml-auto font-mono text-[11px] text-ink-3">{String(items.length).padStart(2, "0")}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-2">
              <AnimatePresence initial={false}>
                {items.map((u) => (
                  <motion.div
                    key={u.id}
                    layout
                    layoutId={`card-${u.id}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: dragId === u.id ? 0.35 : 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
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
                      className="flex cursor-grab border border-ink bg-paper-50 transition-shadow hover:shadow-[3px_3px_0_0_#151513] active:cursor-grabbing"
                    >
                      <span className={cn("w-1.5 shrink-0", col.bar)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 border-b border-line px-2.5 py-1">
                          <span className="font-mono text-[11px] font-semibold text-ink">{u.key}</span>
                          <LaneDot lane={u.lane} />
                          <span className="font-mono text-[10px] text-ink-3">W{u.wave}</span>
                          {u.blocked_by?.length > 0 && u.status !== "done" && (
                            <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-ink-3" title={`Waiting on ${u.blocked_by.join(", ")}`}>
                              <Lock className="h-3 w-3" /> {u.blocked_by.join(",")}
                            </span>
                          )}
                          {u.ready && <span className="ml-auto bg-go px-1.5 font-mono text-[9.5px] font-semibold text-white">READY</span>}
                        </div>
                        <div className="px-2.5 pt-2 text-[13.5px] font-semibold leading-5 text-ink">{u.title}</div>
                        <div className="flex items-center gap-2 px-2.5 pb-2 pt-2.5">
                          <AgentTag agent={u.agent} compact />
                          <RiskBadge risk={u.risk} />
                          <span className="ml-auto font-mono text-[10px] text-ink-3">{formatTokens(u.est_tokens)}</span>
                        </div>
                        {u.review && (
                          <div className="flex items-center justify-between border-t border-line px-2.5 py-1">
                            <span className="label">Gate</span>
                            <span className={cn("px-1.5 font-mono text-[9.5px] font-semibold", VERDICT_CLS[u.review.verdict] || "bg-paper-200")}>{u.review.verdict}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!items.length && <div className="hatch grid flex-1 place-items-center border border-dashed border-line-strong py-8 font-mono text-[11px] uppercase tracking-wider text-ink-3 opacity-80">Drop strips here</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
