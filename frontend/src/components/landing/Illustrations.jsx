import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FileText, Folder, ShieldCheck, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/* Small, self-contained product illustrations for the landing page. They use
 * the same visual language as the console so the page shows the real product
 * vocabulary rather than abstract art. */

const FEED = [
  ["U1", "claude-code", "Define data model and migrations", "done"],
  ["U2", "codex", "Write API contract and shared types", "done"],
  ["U4", "claude-code", "Build CRUD endpoints", "review"],
  ["U5", "cursor", "Build core flow screens", "running"],
  ["U8", "human", "Choose auth provider (ADR)", "queued"],
  ["U6", "cursor", "Wire UI to API with error states", "blocked"],
];
const FEED_STYLE = {
  done: "text-ion",
  review: "text-amber",
  running: "text-signal",
  queued: "text-fog-3",
  blocked: "text-fog-4",
};

export function TelemetryCard() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(id);
  }, []);
  // Key rows by feed position so only the oldest row leaves and one new row arrives per tick.
  const rows = Array.from({ length: 4 }, (_, i) => {
    const n = (tick + i) % FEED.length;
    return [n, ...FEED[n]];
  });
  return (
    <div className="panel w-full max-w-md overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <span className="label">Live run · wave 2 of 3</span>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-ion">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ion" /> 3 agents
        </span>
      </div>
      <ul className="divide-y divide-white/[0.04] font-mono text-[12px]">
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map(([n, key, agent, title, state]) => (
            <motion.li
              key={n}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="flex items-center gap-3 px-4 py-2.5"
            >
              <span className="w-6 text-fog-4">{key}</span>
              <span className="w-20 truncate text-fog-3">{agent}</span>
              <span className="flex-1 truncate text-fog-2">{title}</span>
              <span className={cn("w-14 text-right", FEED_STYLE[state])}>{state}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

export function SpecSnippet() {
  const items = [
    ["Unauthenticated requests return 401", true],
    ["Core flow works at 375px width", true],
    ["Migrations apply from zero and revert", true],
    ["p95 read latency under 300 ms", false],
  ];
  return (
    <div className="rounded-xl border border-white/[0.07] bg-ink-950/70 p-4 font-mono text-[12px] leading-6">
      <div className="text-fog-4"># Incident Timeline</div>
      <div className="text-fog-3">## Acceptance criteria</div>
      {items.map(([text, checked], i) => (
        <motion.div
          key={text}
          initial={{ opacity: 0, x: -6 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 * i }}
          className="flex items-center gap-2"
        >
          <span className={cn("grid h-3.5 w-3.5 place-items-center rounded-[4px] border", checked ? "border-ion/60 bg-ion/15" : "border-white/15")}>
            {checked && <Check className="h-2.5 w-2.5 text-ion" />}
          </span>
          <span className={checked ? "text-fog-2" : "text-fog-3"}>{text}</span>
        </motion.div>
      ))}
    </div>
  );
}

const G_NODES = [
  { k: "U1", x: 40, y: 40, c: "#5EE6D0" },
  { k: "U2", x: 40, y: 110, c: "#7AA2FF" },
  { k: "U8", x: 40, y: 180, c: "#FFB547" },
  { k: "U3", x: 170, y: 70, c: "#7AA2FF" },
  { k: "U4", x: 170, y: 140, c: "#7AA2FF" },
  { k: "U6", x: 300, y: 105, c: "#7AA2FF" },
];
const G_EDGES = [["U1", "U4"], ["U2", "U3"], ["U2", "U4"], ["U3", "U6"], ["U4", "U6"], ["U8", "U4"]];

export function MiniGraph({ className }) {
  const at = Object.fromEntries(G_NODES.map((n) => [n.k, n]));
  return (
    <svg viewBox="0 0 340 220" className={cn("w-full", className)}>
      {[40, 170, 300].map((x, i) => (
        <g key={x}>
          <line x1={x} x2={x} y1="12" y2="208" stroke="rgba(255,255,255,.05)" strokeDasharray="2 4" />
          <text x={x} y="214" textAnchor="middle" className="fill-fog-4 font-mono text-[8px]">WAVE {i + 1}</text>
        </g>
      ))}
      {G_EDGES.map(([a, b], i) => {
        const p = at[a];
        const q = at[b];
        const mx = (p.x + q.x) / 2;
        return (
          <path
            key={i}
            d={`M${p.x + 16},${p.y} C${mx},${p.y} ${mx},${q.y} ${q.x - 16},${q.y}`}
            fill="none"
            stroke="rgba(255,143,102,.55)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            className="animate-dash-flow"
          />
        );
      })}
      {G_NODES.map((n, i) => (
        <motion.g
          key={n.k}
          initial={{ opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.08 * i, type: "spring", stiffness: 220, damping: 16 }}
          style={{ transformOrigin: `${n.x}px ${n.y}px` }}
        >
          <rect x={n.x - 16} y={n.y - 12} width="32" height="24" rx="7" fill="#12161F" stroke={n.c} strokeOpacity=".6" />
          <text x={n.x} y={n.y + 3.5} textAnchor="middle" className="fill-fog font-mono text-[9px]">{n.k}</text>
        </motion.g>
      ))}
    </svg>
  );
}

export function VaultTree() {
  const rows = [
    [Folder, "docs/decisions", 0],
    [FileText, "0001-auth-provider.md", 1],
    [FileText, "0002-queue-choice.md", 1],
    [Folder, "conventions", 0],
    [FileText, "style.md", 1],
    [FileText, "AGENTS.md", 0, true],
  ];
  return (
    <div className="rounded-xl border border-white/[0.07] bg-ink-950/70 p-3 font-mono text-[12px]">
      {rows.map(([Icon, name, depth, hot], i) => (
        <div key={i} className={cn("flex items-center gap-2 rounded-md px-2 py-1", hot && "bg-ember/10 text-ember-soft")} style={{ paddingLeft: 8 + depth * 16 }}>
          <Icon className={cn("h-3.5 w-3.5", hot ? "text-ember-soft" : "text-fog-4")} />
          <span className={hot ? "" : "text-fog-3"}>{name}</span>
          {hot && <span className="ml-auto text-[10px] text-ember-soft/80">compiled</span>}
        </div>
      ))}
    </div>
  );
}

export function VerdictCard() {
  const [pass, setPass] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setPass((p) => !p), 3200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="rounded-xl border border-white/[0.07] bg-ink-950/70 p-4">
      <AnimatePresence mode="wait">
        <motion.div
          key={String(pass)}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="flex items-center gap-3"
        >
          <span className={cn("grid h-9 w-9 place-items-center rounded-xl", pass ? "bg-ion/15 text-ion" : "bg-amber/15 text-amber")}>
            {pass ? <ShieldCheck className="h-5 w-5" /> : <TriangleAlert className="h-5 w-5" />}
          </span>
          <div>
            <div className={cn("font-mono text-[13px] font-medium", pass ? "text-ion" : "text-amber")}>
              VERDICT: {pass ? "PASS" : "NEEDS CHANGES"}
            </div>
            <div className="text-xs text-fog-3">{pass ? "6/6 criteria met with evidence" : "Missing test for 401 path · 1 medium finding"}</div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function BudgetMeter() {
  return (
    <div className="space-y-3">
      {[
        ["Estimated", 756, "bg-white/15"],
        ["Merged", 312, "bg-gradient-to-r from-amber to-ember"],
      ].map(([label, v, cls], i) => (
        <div key={label}>
          <div className="mb-1.5 flex justify-between font-mono text-[11px] text-fog-3">
            <span>{label}</span>
            <span>{v}k tokens</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
            <motion.div
              className={cn("h-full rounded-full", cls)}
              initial={{ width: 0 }}
              whileInView={{ width: `${(v / 900) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, delay: 0.2 * i, ease: [0.2, 0.7, 0.2, 1] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
