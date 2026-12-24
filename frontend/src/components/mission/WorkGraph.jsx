import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Lock, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { layoutGraph, NODE_H, NODE_W } from "@/lib/graph";
import { AGENTS, LANES, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const INK = "#0D1915";
const SIG = "#A88346";

/** Orthogonal path with subtle rounded architectural corners. */
function roundedOrthogonalPath(x1, y1, mx, x2, y2) {
  if (Math.abs(y1 - y2) < 1) return `M${x1},${y1} H${x2}`;
  const r = Math.min(10, Math.abs(y2 - y1) / 2, Math.abs(mx - x1), Math.abs(x2 - mx));
  const dirY = y2 > y1 ? 1 : -1;
  return [
    `M${x1},${y1}`,
    `H${mx - r}`,
    `Q${mx},${y1} ${mx},${y1 + dirY * r}`,
    `V${y2 - dirY * r}`,
    `Q${mx},${y2} ${mx + r},${y2}`,
    `H${x2}`,
  ].join(" ");
}

export default function WorkGraph({ units, criticalPath = [], collisions = [], onSelect, selectedId }) {
  const [hover, setHover] = useState(null);
  const [scale, setScale] = useState(1);
  const layout = useMemo(() => layoutGraph(units), [units]);
  const byKey = useMemo(() => Object.fromEntries(units.map((u) => [u.key, u])), [units]);
  const collidingKeys = useMemo(() => new Set(collisions.flatMap((c) => c.units || [])), [collisions]);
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
  const waveStats = useMemo(() => {
    const c = {};
    units.forEach((u) => {
      const w = u.wave || 1;
      if (!c[w]) c[w] = { total: 0, done: 0 };
      c[w].total += 1;
      if (u.status === "done") c[w].done += 1;
    });
    return c;
  }, [units]);

  return (
    <div className="sheet overflow-hidden bg-paper-50">
      <div className="grid-paper overflow-x-auto">
        <div
          className="relative origin-top-left transition-transform duration-200"
          style={{
            width: layout.width * scale,
            height: layout.height * scale,
          }}
        >
          <div
            className="relative origin-top-left"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `scale(${scale})`,
            }}
          >
            <svg width={layout.width} height={layout.height} className="absolute inset-0">
              {layout.waves.map((w, i) => {
                const st = waveStats[w.wave] || { total: 0, done: 0 };
                return (
                  <g key={w.wave}>
                    {i % 2 === 1 && (
                      <rect
                        x={w.x - 14}
                        y={0}
                        width={NODE_W + 28}
                        height={layout.height}
                        fill="rgba(13,25,21,.028)"
                      />
                    )}
                    <text
                      x={w.x}
                      y={30}
                      className="fill-ink font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]"
                    >
                      Wave {w.wave}
                    </text>
                    <text x={w.x + NODE_W} y={30} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">
                      {st.done}/{st.total} done
                    </text>
                    <line
                      x1={w.x}
                      x2={w.x + NODE_W}
                      y1={38}
                      y2={38}
                      stroke={INK}
                      strokeOpacity={0.18}
                      strokeWidth={1}
                    />
                  </g>
                );
              })}
              {layout.edges.map(({ from, to }, idx) => {
                const a = layout.pos[from];
                const b = layout.pos[to];
                const x1 = a.x + NODE_W;
                const y1 = a.y + NODE_H / 2;
                const x2 = b.x - 6;
                const y2 = b.y + NODE_H / 2;
                const laneOffset = ((idx % 3) - 1) * 5;
                const mx = Math.round(b.x - 26 + laneOffset);
                const hot = critical.has(`${from}>${to}`);
                const dim = related && !(related.has(from) && related.has(to));
                const flowing = byKey[from]?.status === "done" && byKey[to]?.status !== "done";
                const d = roundedOrthogonalPath(x1, y1, mx, x2, y2);
                return (
                  <g key={`${from}-${to}`} opacity={dim ? 0.14 : 1} className="transition-opacity duration-300">
                    <path
                      d={d}
                      fill="none"
                      stroke={hot ? SIG : INK}
                      strokeOpacity={hot ? 0.95 : 0.3}
                      strokeWidth={hot ? 2.1 : 1.25}
                      strokeDasharray={flowing ? "4 6" : undefined}
                      className={cn(flowing && "animate-march")}
                    />
                    <path
                      d={`M${x2 - 1},${y2 - 4} L${x2 + 5},${y2} L${x2 - 1},${y2 + 4} z`}
                      fill={hot ? SIG : INK}
                      fillOpacity={hot ? 1 : 0.45}
                    />
                    <circle cx={x1} cy={y1} r={2.5} fill={hot ? SIG : INK} fillOpacity={hot ? 1 : 0.45} />
                  </g>
                );
              })}
            </svg>
            {units.map((u, i) => {
              const p = layout.pos[u.key];
              if (!p) return null;
              const s = STATUS[u.status] || STATUS.todo;
              const onCritical = criticalPath.includes(u.key);
              const hasCollision = collidingKeys.has(u.key);
              const dim = related && !related.has(u.key);
              const locked = u.blocked_by?.length > 0 && u.status === "todo";
              return (
                <motion.button
                  key={u.id}
                  initial={{ opacity: 0, y: p.y + 6, x: p.x }}
                  animate={{ opacity: dim ? 0.3 : 1, x: p.x, y: p.y }}
                  transition={{ delay: Math.min(i * 0.025, 0.4), duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  onMouseEnter={() => setHover(u.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(u.key)}
                  onBlur={() => setHover(null)}
                  onClick={() => onSelect?.(u)}
                  aria-label={`${u.key} ${u.title}, ${s.label}`}
                  className={cn(
                    "group absolute left-0 top-0 flex overflow-hidden rounded-xl border bg-paper-50/95 text-left shadow-card backdrop-blur-sm transition-all hover:shadow-card-hover",
                    hasCollision ? "border-stop" : onCritical ? "border-sig shadow-glow" : "border-line-strong",
                    selectedId === u.id && "ring-2 ring-sig",
                  )}
                  style={{ width: NODE_W, height: NODE_H }}
                >
                  <span className={cn("w-1.5 shrink-0", s.bar, u.status === "in_progress" && "animate-pulse")} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-1.5 border-b border-line px-2.5 py-1">
                      <span className="font-mono text-[11px] font-semibold text-ink">{u.key}</span>
                      <span
                        className="grid h-3.5 w-3.5 place-items-center rounded-full font-mono text-[8.5px] font-semibold text-white"
                        style={{ background: LANES[u.lane]?.color || INK }}
                      >
                        {LANES[u.lane]?.code || "B"}
                      </span>
                      {onCritical && (
                        <span className="rounded-full bg-sig px-1.5 font-mono text-[8px] font-semibold text-white">
                          CRIT
                        </span>
                      )}
                      {hasCollision && <AlertTriangle className="h-3 w-3 text-stop" title="File path overlap in this wave" />}
                      <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-ink-3">
                        {locked && <Lock className="h-3 w-3" />}
                        {AGENTS[u.agent]?.short}
                      </span>
                    </span>
                    <span className="line-clamp-2 px-2.5 pt-1.5 text-[12.5px] font-semibold leading-4 text-ink" title={u.title}>
                      {u.title}
                    </span>
                    <span
                      className={cn(
                        "mt-auto flex items-center gap-1.5 px-2.5 pb-1.5 font-mono text-[10px] uppercase tracking-wider",
                        u.ready ? "text-go" : s.text,
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", u.ready ? "bg-go" : s.dot)} />
                      {u.ready ? "Ready" : s.label}
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend & Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper-100/65 px-4 py-2.5 font-mono text-[10.5px] text-ink-3">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-sig" /> Critical Path</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-go" /> Ready / Verified</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sig" /> Active</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-caution" /> In Review</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, +(s - 0.1).toFixed(2)))}
            className="grid h-7 w-7 place-items-center rounded-lg border border-line-strong bg-paper-50 text-ink-2 hover:text-ink"
            aria-label="Zoom out graph"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-paper-50 px-2 py-1 text-[10px] text-ink-2 hover:text-ink"
            title="Reset zoom"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.25, +(s + 0.1).toFixed(2)))}
            className="grid h-7 w-7 place-items-center rounded-lg border border-line-strong bg-paper-50 text-ink-2 hover:text-ink"
            aria-label="Zoom in graph"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
