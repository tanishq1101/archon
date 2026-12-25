import { useState } from "react";
import { ArrowRight, Check, Copy, Lock, RotateCcw } from "lucide-react";
import { AgentTag, RiskBadge } from "@/components/common/Badges";
import { STATUSES } from "@/lib/constants";
import { copyText } from "@/lib/clipboard";
import { unitPrompt } from "@/lib/graph";
import { cn } from "@/lib/utils";

const NEXT = {
  todo: { to: "in_progress", label: "Start", icon: ArrowRight },
  in_progress: { to: "review", label: "Send to review", icon: ArrowRight },
  review: { to: "done", label: "Mark done", icon: Check },
  done: { to: "todo", label: "Reopen", icon: RotateCcw },
};

const VERDICT = {
  PASS: ["Passed review", "text-go"],
  "NEEDS CHANGES": ["Needs changes", "text-caution-deep"],
  FAIL: ["Failed review", "text-stop"],
};

function Card({ unit, mission, dragging, onDragStart, onDragEnd, onMove, onSelect }) {
  const next = NEXT[unit.status];
  const waiting = unit.blocked_by?.length > 0 && unit.status !== "done";
  const verdict = unit.status !== "done" && VERDICT[unit.review?.verdict];
  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn("cursor-grab rounded-lg border border-line bg-white p-4 shadow-card active:cursor-grabbing", dragging && "opacity-40")}
    >
      <button type="button" onClick={() => onSelect(unit)} className="block w-full text-left text-[14.5px] font-semibold leading-snug text-ink hover:underline">
        {unit.title}
      </button>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-[13px] text-ink-3">{unit.key}</span>
        <AgentTag agent={unit.agent} />
        <RiskBadge risk={unit.risk} />
      </div>
      {waiting && (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-3">
          <Lock className="h-3.5 w-3.5" /> Waiting for {unit.blocked_by.join(", ")}
        </p>
      )}
      {verdict && <p className={cn("mt-2 text-[13px] font-medium", verdict[1])}>{verdict[0]}</p>}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onMove(unit, next.to)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-paper-100 px-3 text-[13px] font-medium text-ink hover:bg-paper-200"
        >
          <next.icon className="h-3.5 w-3.5" /> {next.label}
        </button>
        <button
          type="button"
          onClick={() => copyText(unitPrompt(unit, mission), `Prompt for ${unit.key} copied`)}
          aria-label={`Copy the prompt for ${unit.key}`}
          title="Copy prompt"
          className="grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-paper-100 hover:text-ink"
        >
          <Copy className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

export default function Board({ units, mission, onMove, onSelect }) {
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((col) => {
        const items = units.filter((u) => u.status === col.id);
        return (
          <section
            key={col.id}
            aria-label={col.label}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col.id);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              const unit = units.find((u) => u.id === dragId);
              setOver(null);
              setDragId(null);
              if (unit && unit.status !== col.id) onMove(unit, col.id);
            }}
            className={cn("rounded-xl bg-paper-100 p-3 transition-colors md:min-h-[280px]", over === col.id && "bg-[#DCE5DE]")}
          >
            <h3 className="flex items-center gap-2 px-1.5 pb-3 pt-1 text-[14.5px] font-semibold text-ink">
              <span className={cn("h-2.5 w-2.5 rounded-full", col.dot)} />
              {col.label}
              <span className="num font-normal text-ink-3">{items.length}</span>
            </h3>
            <ul className="space-y-2.5">
              {items.map((u) => (
                <Card
                  key={u.id}
                  unit={u}
                  mission={mission}
                  dragging={dragId === u.id}
                  onDragStart={(e) => {
                    setDragId(u.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", u.key);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOver(null);
                  }}
                  onMove={onMove}
                  onSelect={onSelect}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
