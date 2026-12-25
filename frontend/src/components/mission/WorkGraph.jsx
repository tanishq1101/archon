import { useMemo, useState } from "react";
import { Minus, Plus, TriangleAlert } from "lucide-react";
import { layoutGraph, NODE_H, NODE_W } from "@/lib/graph";
import { AGENTS, STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const LINE = "#7C8B84";
const LONGEST = "#A88346";

function connector(x1, y1, mx, x2, y2) {
  if (Math.abs(y1 - y2) < 1) return `M${x1},${y1} H${x2}`;
  const r = Math.min(10, Math.abs(y2 - y1) / 2, Math.abs(mx - x1), Math.abs(x2 - mx));
  const dir = y2 > y1 ? 1 : -1;
  return `M${x1},${y1} H${mx - r} Q${mx},${y1} ${mx},${y1 + dir * r} V${y2 - dir * r} Q${mx},${y2} ${mx + r},${y2} H${x2}`;
}

export default function WorkGraph({ units, criticalPath = [], collisions = [], onSelect }) {
  const [hover, setHover] = useState(null);
  const [scale, setScale] = useState(1);
  const layout = useMemo(() => layoutGraph(units), [units]);
  const byKey = useMemo(() => Object.fromEntries(units.map((u) => [u.key, u])), [units]);
  const colliding = useMemo(() => new Set(collisions.flatMap((c) => c.units || [])), [collisions]);
  const longest = useMemo(() => new Set(criticalPath.slice(1).map((k, i) => `${criticalPath[i]}>${k}`)), [criticalPath]);
  const related = useMemo(() => {
    if (!hover) return null;
    const set = new Set([hover, ...(byKey[hover]?.depends_on || [])]);
    units.forEach((u) => u.depends_on?.includes(hover) && set.add(u.key));
    return set;
  }, [hover, byKey, units]);
  const zoom = (by) => setScale((s) => Math.min(1.3, Math.max(0.6, +(s + by).toFixed(2))));

  return (
    <div className="overflow-hidden rounded-xl bg-[#EDF2EE]">
      <div className="overflow-x-auto">
        <div style={{ width: layout.width * scale, height: layout.height * scale }}>
          <div className="relative origin-top-left" style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}>
            <svg width={layout.width} height={layout.height} className="absolute inset-0" aria-hidden="true">
              {layout.waves.map((w) => (
                <text key={w.wave} x={w.x} y={30} className="fill-ink text-[14px] font-semibold">
                  Wave {w.wave}
                </text>
              ))}
              {layout.edges.map(({ from, to }, i) => {
                const a = layout.pos[from];
                const b = layout.pos[to];
                const y2 = b.y + NODE_H / 2;
                const hot = longest.has(`${from}>${to}`);
                const dim = related && !(related.has(from) && related.has(to));
                const color = hot ? LONGEST : LINE;
                const d = connector(a.x + NODE_W, a.y + NODE_H / 2, Math.round(b.x - 30 + ((i % 3) - 1) * 6), b.x - 6, y2);
                return (
                  <g key={`${from}-${to}`} opacity={dim ? 0.15 : 1} className="transition-opacity duration-200">
                    <path d={d} fill="none" stroke={color} strokeWidth={hot ? 2.5 : 1.5} />
                    <path d={`M${b.x - 8},${y2 - 5} L${b.x - 1},${y2} L${b.x - 8},${y2 + 5} z`} fill={color} />
                  </g>
                );
              })}
            </svg>
            {units.map((u) => {
              const p = layout.pos[u.key];
              if (!p) return null;
              const s = STATUS[u.status] || STATUS.todo;
              const collides = colliding.has(u.key);
              const state = u.ready ? "Ready" : u.blocked_by?.length && u.status === "todo" ? "Waiting" : s.label;
              return (
                <button
                  key={u.id}
                  type="button"
                  onMouseEnter={() => setHover(u.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(u.key)}
                  onBlur={() => setHover(null)}
                  onClick={() => onSelect?.(u)}
                  aria-label={`${u.key} ${u.title}, ${state}${collides ? ", shares files with another unit in this wave" : ""}`}
                  title={u.title}
                  className={cn(
                    "absolute flex flex-col rounded-lg border bg-white px-3.5 py-3 text-left shadow-card transition-opacity duration-200 hover:border-ink/40",
                    collides ? "border-stop" : "border-transparent",
                    related && !related.has(u.key) && "opacity-30",
                  )}
                  style={{ left: p.x, top: p.y, width: NODE_W, height: NODE_H }}
                >
                  <span className="line-clamp-2 text-[14px] font-semibold leading-[1.3] text-ink">{u.title}</span>
                  <span className="mt-auto flex w-full items-center gap-2 text-[12.5px] text-ink-3">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", u.ready ? "bg-go-light" : s.dot)} />
                    <span className={cn(u.ready && "font-semibold text-go")}>{state}</span>
                    {collides && <TriangleAlert className="h-3.5 w-3.5 text-stop" />}
                    <span className="ml-auto truncate">{AGENTS[u.agent]?.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-4 pt-1 text-[13.5px] text-ink-2">
        <span className="flex items-center gap-2">
          <span className="h-[3px] w-6 rounded bg-sig" /> Longest chain: a delay here delays the mission
        </span>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => zoom(-0.1)} aria-label="Zoom out" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white">
            <Minus className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setScale(1)} aria-label="Reset zoom" className="num h-8 rounded-full px-2 hover:bg-white">
            {Math.round(scale * 100)}%
          </button>
          <button type="button" onClick={() => zoom(0.1)} aria-label="Zoom in" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white">
            <Plus className="h-4 w-4" />
          </button>
        </span>
      </div>
    </div>
  );
}
