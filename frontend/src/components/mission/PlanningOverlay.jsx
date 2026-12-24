import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { Spinner } from "@/components/common/Loaders";
import { cn } from "@/lib/utils";

const STAGES = [
  "Parsing specification charter & acceptance checks",
  "Partitioning disjoint file scopes across agents",
  "Resolving cycle-free DAG & critical path",
  "Assigning parallel execution waves & token caps",
];

const NODES = [
  { id: "U1", x: 32, y: 26, wave: 0 },
  { id: "U2", x: 32, y: 66, wave: 0 },
  { id: "U3", x: 32, y: 106, wave: 0 },
  { id: "U4", x: 162, y: 36, wave: 1 },
  { id: "U5", x: 162, y: 86, wave: 1 },
  { id: "U6", x: 292, y: 61, wave: 2 },
];

const EDGES = [
  [0, 3],
  [1, 3],
  [1, 4],
  [2, 4],
  [3, 5],
  [4, 5],
];

export default function PlanningOverlay({ open }) {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (!open) {
      setStageIdx(0);
      return undefined;
    }
    const id = setInterval(() => {
      setStageIdx((s) => (s < STAGES.length - 1 ? s + 1 : s));
    }, 900);
    return () => clearInterval(id);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Composing work graph"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-forest text-paper-50 shadow-2xl"
          >
            {/* Animated Live 3-Wave DAG Blueprint */}
            <div className="grid-paper-dark relative border-b border-white/10 bg-forest-deep/90 px-6 py-5">
              <div className="mb-2 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em] text-sig-light">
                <span>Wave 1 · Contracts</span>
                <span>Wave 2 · Parallel</span>
                <span>Wave 3 · Gate</span>
              </div>
              <svg viewBox="0 0 388 142" className="w-full" aria-hidden="true">
                {EDGES.map(([a, b], idx) => {
                  const na = NODES[a];
                  const nb = NODES[b];
                  const x1 = na.x + 64;
                  const y1 = na.y + 13;
                  const x2 = nb.x;
                  const y2 = nb.y + 13;
                  const mid = (x1 + x2) / 2;
                  const d = `M${x1},${y1} H${mid} V${y2} H${x2}`;
                  const hot = a === 0 || b === 5;
                  return (
                    <g key={idx}>
                      <motion.path
                        d={d}
                        fill="none"
                        stroke={hot ? "#CCA96A" : "#4E6E62"}
                        strokeWidth={hot ? 1.8 : 1.2}
                        strokeDasharray="4 5"
                        initial={{ pathLength: 0, opacity: 0.3 }}
                        animate={{ pathLength: 1, opacity: 0.95 }}
                        transition={{ duration: 0.85, delay: idx * 0.12 }}
                        className="animate-march"
                      />
                    </g>
                  );
                })}
                {NODES.map((n, idx) => {
                  const active = stageIdx >= n.wave;
                  return (
                    <motion.g
                      key={n.id}
                      initial={{ opacity: 0.35, scale: 0.96 }}
                      animate={{ opacity: active ? 1 : 0.45, scale: 1 }}
                      transition={{ duration: 0.35, delay: idx * 0.08 }}
                    >
                      <rect
                        x={n.x}
                        y={n.y}
                        width="64"
                        height="26"
                        rx="7"
                        fill={active ? "#162E26" : "#0D1915"}
                        stroke={active ? (n.wave === 2 ? "#1F7A59" : "#CCA96A") : "rgba(255,255,255,0.16)"}
                        strokeWidth="1.2"
                      />
                      <rect
                        x={n.x}
                        y={n.y}
                        width="5"
                        height="26"
                        rx="2.5"
                        fill={n.wave === 2 ? "#1F7A59" : "#CCA96A"}
                      />
                      <text
                        x={n.x + 15}
                        y={n.y + 16.5}
                        fill="#F8F7F3"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {n.id}
                      </text>
                      <motion.circle
                        cx={n.x + 52}
                        cy={n.y + 13}
                        r="2.8"
                        fill={n.wave === 2 ? "#4AD69B" : "#CCA96A"}
                        animate={{ opacity: active ? [0.35, 1, 0.35] : 0.2 }}
                        transition={{ duration: 1.4, delay: idx * 0.15, repeat: Infinity }}
                      />
                    </motion.g>
                  );
                })}
              </svg>
            </div>

            {/* Stepped Progress Detail */}
            <div className="p-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="title text-[26px] text-paper-50">Composing Work Graph</h3>
                <span className="rounded-full border border-sig/35 bg-sig/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sig-light">
                  DAG Planner
                </span>
              </div>

              <ol className="mt-5 space-y-2.5">
                {STAGES.map((text, idx) => {
                  const done = idx < stageIdx;
                  const current = idx === stageIdx;
                  return (
                    <li
                      key={text}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors",
                        current
                          ? "bg-white/[0.08] text-paper-50"
                          : done
                            ? "text-paper-200/80"
                            : "text-paper-300/45",
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-go-light" />
                      ) : current ? (
                        <Spinner className="h-4 w-4 shrink-0 text-sig-light" />
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-white/20 ml-1 mr-1" />
                      )}
                      <span>{text}</span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-1/2 animate-scan rounded-full bg-gradient-to-r from-transparent via-sig-light to-go-light" />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
