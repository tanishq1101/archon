import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock } from "lucide-react";
import { AgentTag, LaneDot } from "@/components/common/Badges";
import { RISK, STATUSES } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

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
            className={cn("flex min-h-[220px] flex-col rounded-2xl border bg-ink-900/50 p-3 transition-colors", over === col.id ? "border-ember/40 bg-ember/[0.04]" : "border-white/[0.06]")}
          >
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className={cn("h-2 w-2 rounded-full", col.dot)} />
              <span className="text-[13px] font-medium text-fog">{col.label}</span>
              <span className="ml-auto font-mono text-[11px] text-fog-4">{items.length}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <AnimatePresence initial={false}>
                {items.map((u) => (
                  <motion.div
                    key={u.id}
                    layout
                    layoutId={`card-${u.id}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: dragId === u.id ? 0.4 : 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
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
                      className="cursor-grab rounded-xl border border-white/[0.07] bg-ink-850 p-3 transition-colors hover:border-white/[0.16] active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2">
                        <LaneDot lane={u.lane} />
                        <span className="font-mono text-[11px] text-fog-3">{u.key}</span>
                        <span className="font-mono text-[10px] text-fog-4">W{u.wave}</span>
                        {u.blocked_by?.length > 0 && u.status !== "done" && (
                          <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-fog-4" title={`Waiting on ${u.blocked_by.join(", ")}`}>
                            <Lock className="h-3 w-3" /> {u.blocked_by.join(",")}
                          </span>
                        )}
                        {u.ready && <span className="ml-auto rounded bg-ion/15 px-1.5 font-mono text-[9.5px] text-ion">READY</span>}
                      </div>
                      <div className="mt-2 text-[13px] font-medium leading-5 text-fog">{u.title}</div>
                      <div className="mt-3 flex items-center gap-2">
                        <AgentTag agent={u.agent} compact />
                        <span className={cn("rounded border px-1.5 py-px font-mono text-[10px]", RISK[u.risk]?.cls)}>{u.risk}</span>
                        <span className="ml-auto font-mono text-[10px] text-fog-4">{formatTokens(u.est_tokens)}</span>
                      </div>
                      {u.review && (
                        <div className={cn("mt-2 font-mono text-[10px]", u.review.verdict === "PASS" ? "text-ion" : u.review.verdict === "FAIL" ? "text-ember" : "text-amber")}>
                          Gate: {u.review.verdict}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!items.length && <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-white/[0.06] py-8 text-xs text-fog-4">Drop units here</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
