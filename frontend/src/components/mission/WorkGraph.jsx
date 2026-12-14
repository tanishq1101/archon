import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import { layoutGraph, NODE_H, NODE_W } from "@/lib/graph";
import { AGENTS, LANES, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_STROKE = { todo: "rgba(255,255,255,.12)", in_progress: "#7AA2FF", review: "#FFB547", done: "#5EE6D0" };

export default function WorkGraph({ units, criticalPath = [], onSelect, selectedId }) {
  const [hover, setHover] = useState(null);
  const layout = useMemo(() => layoutGraph(units), [units]);
  const byKey = useMemo(() => Object.fromEntries(units.map((u) => [u.key, u])), [units]);
  const critical = useMemo(() => {
    const set = new Set();
    for (let i = 1; i < criticalPath.length; i++) set.add(`${criticalPath[i - 1]}>${criticalPath[i]}`);
    return set;
  }, [criticalPath]);
  const related = useMemo(() => {
    if (!hover) return null;
    const s = new Set([hover]);
    byKey[hover]?.depends_on?.forEach((d) => s.add(d));
    units.forEach((u) => u.depends_on?.includes(hover) && s.add(u.key));
    return s;
  }, [hover, byKey, units]);

  return (
    <div className="relative overflow-x-auto rounded-2xl border border-white/[0.06] bg-ink-950/60">
      <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" style={{ width: Math.max(layout.width, 100) }} />
      <div className="relative" style={{ width: layout.width, height: layout.height }}>
        <svg width={layout.width} height={layout.height} className="absolute inset-0">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="rgba(255,255,255,.35)" />
            </marker>
            <marker id="arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#FF8F66" />
            </marker>
          </defs>
          {layout.waves.map((w) => (
            <g key={w.wave}>
              <text x={w.x + 2} y={30} className="fill-fog-4 font-mono text-[10px] uppercase tracking-[0.14em]">
                Wave {w.wave}
              </text>
              <line x1={w.x} x2={w.x + NODE_W} y1={38} y2={38} stroke="rgba(255,255,255,.06)" />
            </g>
          ))}
          {layout.edges.map(({ from, to }) => {
            const a = layout.pos[from];
            const b = layout.pos[to];
            const x1 = a.x + NODE_W;
            const y1 = a.y + NODE_H / 2;
            const x2 = b.x - 4;
            const y2 = b.y + NODE_H / 2;
            const mx = (x1 + x2) / 2;
            const hot = critical.has(`${from}>${to}`);
            const dim = related && !(related.has(from) && related.has(to));
            const flowing = byKey[from]?.status === "done" && byKey[to]?.status !== "done";
            return (
              <path
                key={`${from}-${to}`}
                d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                fill="none"
                stroke={hot ? "#FF8F66" : "rgba(255,255,255,.22)"}
                strokeWidth={hot ? 1.6 : 1.1}
                strokeDasharray={flowing || hot ? "5 5" : undefined}
                markerEnd={`url(#${hot ? "arrow-hot" : "arrow"})`}
                className={cn("transition-opacity duration-300", (flowing || hot) && "animate-dash-flow")}
                opacity={dim ? 0.12 : 1}
              />
            );
          })}
        </svg>
        {units.map((u, i) => {
          const p = layout.pos[u.key];
          if (!p) return null;
          const s = STATUS[u.status] || STATUS.todo;
          const onCritical = criticalPath.includes(u.key);
          const dim = related && !related.has(u.key);
          return (
            <motion.button
              key={u.id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: dim ? 0.35 : 1, scale: 1, x: p.x, y: p.y }}
              transition={{ delay: Math.min(i * 0.025, 0.4), type: "spring", stiffness: 260, damping: 26 }}
              onMouseEnter={() => setHover(u.key)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(u)}
              className={cn(
                "absolute left-0 top-0 flex flex-col justify-between rounded-xl border bg-ink-850/95 px-3 py-2.5 text-left shadow-panel backdrop-blur transition-colors hover:bg-ink-800",
                selectedId === u.id && "ring-2 ring-ember/60",
              )}
              style={{ width: NODE_W, height: NODE_H, borderColor: STATUS_STROKE[u.status] || STATUS_STROKE.todo }}
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: LANES[u.lane]?.color }} />
                <span className="font-mono text-[11px] text-fog-3">{u.key}</span>
                {onCritical && <span className="rounded bg-ember/15 px-1 font-mono text-[9px] text-ember-soft">CRIT</span>}
                <span className="ml-auto flex items-center gap-1.5 font-mono text-[10px] text-fog-4">
                  {u.blocked_by?.length > 0 && u.status === "todo" && <Lock className="h-3 w-3" />}
                  {AGENTS[u.agent]?.short}
                </span>
              </div>
              <div className="line-clamp-1 text-[13px] font-medium text-fog">{u.title}</div>
              <div className={cn("flex items-center gap-1.5 text-[10.5px]", s.text)}>
                <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
                {u.ready ? "Ready to dispatch" : s.label}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
