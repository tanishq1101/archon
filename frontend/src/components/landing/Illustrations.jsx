import { useEffect, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { cn } from "@/lib/utils";

/* Artifacts shown on the landing page. Each one is a real output of the product, drawn as paper. */

export function SpecSheet() {
  const checks = [
    ["Export returns CSV with a header row", true],
    ["PDF matches the invoice template", true],
    ["Date filter is inclusive of both ends", true],
    ["Each export writes one audit_log row", false],
  ];
  return (
    <div className="sheet font-mono text-[12px] leading-6">
      <div className="flex justify-between border-b border-ink bg-ink px-3 py-1 text-[10.5px] uppercase tracking-wider text-paper-100">
        <span>Spec · M-0412</span>
        <span>Rev 2</span>
      </div>
      <div className="px-4 py-3">
        <div className="title font-sans text-[22px] text-ink">Invoice export</div>
        <div className="mt-2 flex gap-2 text-ink-3">
          <span className="text-sig">01</span> Objective
        </div>
        <div className="border-b border-line pb-2 text-ink-2">CSV and PDF export from billing, filtered by date.</div>
        <div className="mt-2 flex gap-2 text-ink-3">
          <span className="text-sig">04</span> Acceptance criteria
        </div>
        {checks.map(([text, ok], i) => (
          <motion.div
            key={text}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.12 * i }}
            className="flex items-center gap-2 border-b border-dashed border-line text-ink"
          >
            <span className={cn("grid h-3.5 w-3.5 place-items-center border text-[9px] leading-none", ok ? "border-ink bg-ink text-paper-50" : "border-ink-3")}>{ok ? "✓" : ""}</span>
            <span className={ok ? "" : "text-ink-3"}>{text}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const G_COLS = [
  [["U1", "crit"], ["U2"], ["U8"]],
  [["U9"], ["U4", "crit"], ["U3"], ["U5"]],
  [["U6", "crit"], ["U7"]],
];

export function StripGraph() {
  const W = 300;
  const colX = [6, 108, 210];
  const rowY = (ci, ri) => 14 + ri * 34 + (4 - G_COLS[ci].length) * 17;
  const pos = {};
  G_COLS.forEach((col, ci) => col.forEach(([k], ri) => (pos[k] = { x: colX[ci], y: rowY(ci, ri) })));
  const edges = [["U1", "U9"], ["U1", "U4", 1], ["U2", "U4"], ["U2", "U3"], ["U8", "U3"], ["U2", "U5"], ["U4", "U6", 1], ["U5", "U6"], ["U3", "U7"]];
  return (
    <div className="sheet grid-paper p-3">
      <svg viewBox={`0 0 ${W} 170`} className="w-full">
        {edges.map(([a, b, crit]) => {
          const p = pos[a];
          const q = pos[b];
          const x1 = p.x + 84;
          const x2 = q.x;
          const mx = (x1 + x2) / 2;
          return (
            <motion.path
              key={a + b}
              d={`M${x1} ${p.y + 11} H${mx} V${q.y + 11} H${x2}`}
              fill="none"
              stroke={crit ? "#FF4F00" : "#151513"}
              strokeWidth={crit ? 2 : 1}
              strokeDasharray={crit ? "none" : "3 2"}
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            />
          );
        })}
        {G_COLS.flat().map(([k, crit]) => (
          <g key={k} transform={`translate(${pos[k].x} ${pos[k].y})`}>
            <rect width="84" height="22" fill="#F7F5F0" stroke="#151513" />
            <rect width="6" height="22" fill={crit ? "#FF4F00" : "#B9B5AA"} />
            <text x="13" y="15" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" fontWeight="600" fill="#151513">
              {k}
            </text>
          </g>
        ))}
        {["W1", "W2", "W3"].map((w, i) => (
          <text key={w} x={colX[i]} y="166" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fill="#6A685F" letterSpacing="1">
            {w}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function VerdictSlip() {
  const rows = [
    ["CSV header row", "pass"],
    ["Date filter inclusive", "pass"],
    ["Audit row per export", "none"],
    ["Hard-coded credential", "crit"],
    ["SQL built from strings", "high"],
  ];
  const mark = { pass: ["✓", "text-go"], none: ["?", "text-caution-deep"], crit: ["✗", "text-stop"], high: ["✗", "text-stop"] };
  return (
    <div className="relative">
      <div className="sheet relative overflow-hidden font-mono text-[12px] leading-6 [clip-path:polygon(0_0,100%_0,100%_calc(100%-8px),95%_100%,90%_calc(100%-8px),85%_100%,80%_calc(100%-8px),75%_100%,70%_calc(100%-8px),65%_100%,60%_calc(100%-8px),55%_100%,50%_calc(100%-8px),45%_100%,40%_calc(100%-8px),35%_100%,30%_calc(100%-8px),25%_100%,20%_calc(100%-8px),15%_100%,10%_calc(100%-8px),5%_100%,0_calc(100%-8px))]">
        <div className="border-b border-dashed border-ink-3 px-4 pb-2 pt-3 text-center text-[10.5px] uppercase tracking-[0.16em] text-ink-2">
          Review gate · U4 · CRUD routes
        </div>
        <div className="px-4 py-2 pb-6">
          {rows.map(([label, r]) => (
            <div key={label} className="flex justify-between">
              <span className="text-ink-2">{label}</span>
              <span className={cn("font-semibold", mark[r][1])}>{mark[r][0]}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-dashed border-ink-3 pt-2 text-ink">
            <span>Verdict</span>
            <span className="font-semibold">FAIL</span>
          </div>
        </div>
      </div>
      <motion.div
        initial={{ scale: 1.6, opacity: 0, rotate: -14 }}
        whileInView={{ scale: 1, opacity: 1, rotate: -9 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.3 }}
        className="absolute -right-2 top-10 border-[3px] border-stop px-3 py-0.5 text-[30px] font-extrabold uppercase leading-none tracking-wide text-stop opacity-90 mix-blend-multiply"
        style={{ fontStretch: "70%" }}
      >
        Held
      </motion.div>
    </div>
  );
}

export function VaultIndex() {
  const docs = [
    ["ADR-007", "Postgres over DynamoDB for billing"],
    ["CONV-03", "API errors are {error, message}"],
    ["API-12", "Invoices service contract"],
    ["RUN-02", "Rotating Stripe keys"],
  ];
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div className="flex-1 space-y-1.5">
        {docs.map(([code, title], i) => (
          <motion.div
            key={code}
            initial={{ x: -10, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="sheet flex items-center gap-3 px-3 py-2"
          >
            <span className="w-16 font-mono text-[11px] font-semibold text-ink">{code}</span>
            <span className="truncate text-[13px] text-ink-2">{title}</span>
          </motion.div>
        ))}
      </div>
      <div className="flex items-center justify-center font-mono text-[11px] text-ink-3 sm:flex-col sm:px-1">
        <span className="hidden sm:block">→</span>
        <span className="sm:hidden">↓</span>
      </div>
      <div className="sheet flex w-full flex-col justify-between bg-ink p-3 font-mono text-[11px] leading-5 text-paper-200 sm:w-44">
        <div>
          <div className="text-sig"># AGENTS.md</div>
          <div>## Errors</div>
          <div className="text-paper-300">- return {"{error, message}"}</div>
          <div>## Never</div>
          <div className="text-paper-300">- commit .env</div>
        </div>
        <div className="mt-3 text-[10px] uppercase tracking-wider text-paper-300">compiled · 4 sources</div>
      </div>
    </div>
  );
}

const BAYS = [
  ["todo", "Queued", "bg-ink-4"],
  ["in_progress", "Running", "bg-sig"],
  ["review", "In review", "bg-caution"],
  ["done", "Merged", "bg-go"],
];
const SEED = [
  { key: "U1", title: "Data model and migrations", agent: "CC", tok: "84k" },
  { key: "U2", title: "API contract and types", agent: "CX", tok: "62k" },
  { key: "U8", title: "Auth provider decision", agent: "HU", tok: "40k" },
  { key: "U4", title: "Invoice CRUD routes", agent: "CC", tok: "128k" },
  { key: "U3", title: "Auth middleware", agent: "CC", tok: "84k" },
  { key: "U5", title: "Core flow screens", agent: "CU", tok: "128k" },
  { key: "U6", title: "Wire UI to API", agent: "CU", tok: "84k" },
];

/** A dispatch board that plays a mission: strips run, go to review and merge in waves. */
const STARTS = [0, 0, 1, 3, 4, 4, 7];
const statusAt = (t, s) => (t < s ? 0 : t < s + 2 ? 1 : t < s + 3 ? 2 : 3);

export function LiveBoard() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => (t + 1) % 12), 1400);
    return () => clearInterval(id);
  }, []);
  const state = STARTS.map((s) => statusAt(tick, s));

  return (
    <LayoutGroup>
      <div className="grid gap-px border border-ink bg-ink md:grid-cols-4">
        {BAYS.map(([id, label, bar], bi) => {
          const items = SEED.filter((_, i) => state[i] === bi);
          return (
            <div key={id} className="flex min-h-[260px] flex-col bg-paper">
              <div className="flex items-center justify-between border-b border-ink px-3 py-2">
                <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                  <span className={cn("h-2.5 w-2.5", bar)} />
                  {label}
                </span>
                <span className="num font-mono text-[11px] text-ink-3">{String(items.length).padStart(2, "0")}</span>
              </div>
              <div className="flex-1 space-y-1.5 p-2">
                {items.map((u) => (
                  <motion.div
                    layout
                    layoutId={u.key}
                    key={u.key}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="flex items-stretch border border-ink bg-paper-50"
                  >
                    <span className={cn("w-2 shrink-0", bar)} />
                    <span className="flex w-11 shrink-0 items-center justify-center border-r border-line font-mono text-[12px] font-semibold">{u.key}</span>
                    <span className="min-w-0 flex-1 truncate px-2 py-2 text-[13px] text-ink">{u.title}</span>
                    <span className="flex items-center border-l border-line px-1.5 font-mono text-[10px] text-ink-3">{u.agent}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
