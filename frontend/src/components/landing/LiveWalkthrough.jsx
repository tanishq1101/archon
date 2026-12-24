import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenCheck,
  CheckCircle2,
  Network,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "vault",
    num: "01",
    tab: "Vault & Spec",
    eyebrow: "Stage 01 · Ground Intent in Your Context Vault",
    headline: "One sentence of intent becomes a falsifiable engineering charter.",
    sub: "Meridian retrieves your team's ADRs, API contracts, and security invariants before compiling checkable acceptance criteria.",
    icon: BookOpenCheck,
  },
  {
    id: "graph",
    num: "02",
    tab: "Work Graph",
    eyebrow: "Stage 02 · Cycle-Free Parallel Work Graph (DAG)",
    headline: "Decompose into zero-collision waves with strict file ownership.",
    sub: "Units in the same wave never touch overlapping paths—eliminating merge conflicts across Claude Code, Codex, and Cursor.",
    icon: Network,
  },
  {
    id: "dispatch",
    num: "03",
    tab: "Agent Dispatch",
    eyebrow: "Stage 03 · One-Click CLI & IDE Agent Dispatch",
    headline: "Every coding agent receives a surgical, vault-grounded brief.",
    sub: "Run agents in your own terminal or IDE—Meridian generates exact prompts, file boundaries, and runnable verification commands.",
    icon: Terminal,
  },
  {
    id: "gate",
    num: "04",
    tab: "Review Gate",
    eyebrow: "Stage 04 · Deterministic Review Gate",
    headline: "Nothing merges on an agent's word alone.",
    sub: "Every returned diff is audited line-by-line against acceptance criteria, file boundaries, leaked secrets, and SQL safety.",
    icon: ShieldCheck,
  },
];

function VaultStageView() {
  const vaultDocs = [
    { id: "[1]", title: "ADR-004: Tenant Isolation & Postgres RLS", note: "Enforce non-null tenant_id predicate on all queries" },
    { id: "[2]", title: "API Error Envelope & Structured Logging", note: "Return {error, message, request_id} · no raw stack traces" },
    { id: "[3]", title: "AGENTS.md Repository Guardrails", note: "Integer cents only · escape CSV formula characters" },
  ];
  const criteria = [
    "Double-entry ledger amounts serialized in integer cents [1]",
    "GET /api/invoices/export enforces ISO date_from / date_to",
    "Every query scoped to authenticated user tenant_id [1]",
    "CSV cells escape leading =, +, -, @ formula injection [3]",
    "Unauthenticated requests return HTTP 401 envelope [2]",
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
      <div className="space-y-4 rounded-2xl border border-white/10 bg-forest-mid/80 p-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">Operator Intent Brief</div>
          <div className="mt-2.5 rounded-xl border border-white/10 bg-forest-deep/90 p-4 font-mono text-[13px] leading-6 text-paper-50">
            &ldquo;Build date-filtered CSV &amp; PDF invoice exports with integer-cent accuracy, Postgres tenant RLS, and 401 auth guards.&rdquo;
            <span className="ml-1 inline-block h-4 w-1.5 animate-blink align-middle bg-sig-light" />
          </div>
        </div>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-go-light">
            Retrieved Context Vault Records (BM25 · Cited)
          </div>
          <div className="mt-2.5 space-y-2">
            {vaultDocs.map((d, i) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.12 + i * 0.12 }}
                className="rounded-xl border border-sig/25 bg-forest-deep/70 px-3.5 py-2.5"
              >
                <div className="font-mono text-[12px] font-semibold text-paper-50">
                  <span className="text-sig-light">{d.id}</span> {d.title}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-paper-300/75">{d.note}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper-50 p-6 text-ink shadow-panel">
        <div>
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-sig-deep">
            <span>Compiled Specification Charter</span>
            <span>M-014</span>
          </div>
          <h4 className="mt-1.5 font-serif text-[26px] leading-tight text-ink">
            Multi-Tenant Invoice Export Pipeline
          </h4>
          <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
            Verifiable Acceptance Criteria
          </div>
          <ul className="mt-3 space-y-2.5">
            {criteria.map((c, i) => (
              <motion.li
                key={c}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 + i * 0.1 }}
                className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-100/75 px-3.5 py-2 text-[13px] text-ink"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-go" />
                <span>{c}</span>
              </motion.li>
            ))}
          </ul>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-forest px-4 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-paper-100">
          <span>Status: Charter Locked · 5 Acceptance Checks</span>
          <span className="text-sig-light">Ready for DAG Plan →</span>
        </div>
      </div>
    </div>
  );
}

function GraphStageView() {
  const waves = [
    {
      label: "Wave 1 · Foundation (3 Parallel)",
      units: [
        { k: "U1", agent: "Claude Code", title: "Ledger Schema & Migration", scope: "db/migrations/010.sql", crit: true, status: "done" },
        { k: "U2", agent: "Codex CLI", title: "OpenAPI Billing Contract", scope: "api/openapi-billing.yaml", status: "done" },
        { k: "U3", agent: "Engineer", title: "Tenant RLS Policy ADR", scope: "docs/adr/004-rls.md", status: "done" },
      ],
    },
    {
      label: "Wave 2 · Core Execution (3 Parallel)",
      units: [
        { k: "U4", agent: "Claude Code", title: "Idempotent Posting Service", scope: "src/services/posting.py", crit: true, status: "run" },
        { k: "U5", agent: "Claude Code", title: "Signed CSV/PDF Export API", scope: "src/routes/exports.py", status: "run" },
        { k: "U6", agent: "Cursor", title: "Invoice Filter Drawer UI", scope: "web/src/pages/Billing.tsx", status: "run" },
      ],
    },
    {
      label: "Wave 3 · Integration & Audit (2 Parallel)",
      units: [
        { k: "U7", agent: "Cursor", title: "Wire UI Export & Telemetry", scope: "web/src/lib/billingApi.ts", crit: true, status: "queued" },
        { k: "U8", agent: "Codex CLI", title: "Nightly Balance Reconciler", scope: "src/jobs/reconcile.py", status: "queued" },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {waves.map((wave, wi) => (
          <div key={wave.label} className="rounded-2xl border border-white/10 bg-forest-mid/80 p-4">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light">
              <span>{wave.label}</span>
            </div>
            <div className="space-y-2.5">
              {wave.units.map((u, ui) => (
                <motion.div
                  key={u.k}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: wi * 0.14 + ui * 0.08 }}
                  className={cn(
                    "relative overflow-hidden rounded-xl border bg-forest-deep/90 p-3.5 pl-4",
                    u.crit ? "border-sig/60" : "border-white/10",
                  )}
                >
                  <span
                    className={cn(
                      "absolute inset-y-0 left-0 w-1.5",
                      u.status === "done" ? "bg-go-light" : u.status === "run" ? "bg-sig-light animate-pulse" : "bg-ink-4",
                    )}
                  />
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="font-semibold text-sig-light">
                      {u.k} · {u.agent}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase",
                        u.crit ? "bg-sig text-white" : "bg-white/10 text-paper-200",
                      )}
                    >
                      {u.crit ? "Crit Path" : u.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[14px] font-semibold text-paper-50">{u.title}</div>
                  <div className="mt-1 font-mono text-[11px] text-paper-300/70">Scope: {u.scope}</div>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-forest-mid/90 px-4 py-2.5 font-mono text-[11px] text-paper-200">
        <span>
          Critical Path: <strong className="text-sig-light">U1 → U4 → U7</strong>
        </span>
        <span className="text-go-light font-semibold">Path Collisions: 0 Overlapping Files</span>
        <span>Budget: 716k / 1.5M tokens</span>
      </div>
    </div>
  );
}

function DispatchStageView() {
  const panes = [
    {
      agent: "Claude Code · Terminal",
      unit: "U4 · Idempotent Posting Service",
      cmd: "$ claude -p \"Unit U4: Implement idempotent posting\"",
      logs: [
        "✓ Loaded AGENTS.md & ADR-004 (Tenant RLS)",
        "✓ Locked scope: src/services/posting.py",
        "✓ Enforced integer-cent debit == credit invariant",
        "$ pytest tests/test_posting.py -q",
      ],
      foot: "8 passed in 0.42s · 114.5k tokens used",
    },
    {
      agent: "Codex CLI · Sandbox",
      unit: "U2 · OpenAPI Billing Contract",
      cmd: "$ codex exec \"Unit U2: Define OpenAPI contract\"",
      logs: [
        "✓ Validated ISO-8601 date_from / date_to params",
        "✓ Added 401/403/422 typed JSON error schemas",
        "✓ Generated web/src/types/billing.ts",
        "$ npx @redocly/cli lint api/openapi-billing.yaml",
      ],
      foot: "0 errors, 0 warnings · 58.4k tokens used",
    },
    {
      agent: "Cursor · Composer (⌘I)",
      unit: "U6 · Invoice Filter Drawer UI",
      cmd: "Paste Unit U6 brief with locked web/src/pages/**",
      logs: [
        "✓ Imported generated BillingExportParams types",
        "✓ Built responsive date-range drawer (375px–1440px)",
        "✓ Wired loading skeleton, empty & error banner",
        "$ npm run test -- billing",
      ],
      foot: "4 passed in 0.89s · 90.2k tokens used",
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {panes.map((pane, idx) => (
        <motion.div
          key={pane.unit}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.1 }}
          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-forest-deep/95 shadow-panel"
        >
          <div>
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-stop/70" />
                <span className="h-2 w-2 rounded-full bg-caution/80" />
                <span className="h-2 w-2 rounded-full bg-go-light" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-sig-light">{pane.agent}</span>
            </div>
            <div className="p-4">
              <div className="text-[14px] font-semibold text-paper-50">{pane.unit}</div>
              <div className="mt-2 truncate font-mono text-[11px] text-sig-light">{pane.cmd}</div>
              <div className="mt-3 space-y-1.5 font-mono text-[11.5px] leading-5 text-paper-200/85">
                {pane.logs.map((ln, li) => (
                  <motion.div
                    key={ln}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + idx * 0.1 + li * 0.08 }}
                    className={cn(ln.startsWith("$") ? "pt-1 text-paper-50" : "text-go-light/95")}
                  >
                    {ln}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-[10.5px] text-paper-300/80">
            {pane.foot}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function GateStageView() {
  const diffLines = [
    { kind: "meta", text: "@@ -1,4 +1,16 @@ src/routes/exports.py" },
    { kind: "add", text: "+@router.get('/api/invoices/export')" },
    { kind: "add", text: "+async def export_invoices(date_from: date, date_to: date," },
    { kind: "add", text: "+                          user=Depends(require_tenant_user)):" },
    { kind: "add", text: "+    if not user: raise HTTPException(401, 'Unauthorized')" },
    { kind: "add", text: "+    rows = await fetch_invoices(user.tenant_id, date_from, date_to)" },
    { kind: "add", text: "+    return stream_safe_csv(rows, escape_formulas=True)" },
    { kind: "meta", text: "+++ b/tests/test_exports.py" },
    { kind: "add", text: "+def test_export_requires_auth(client):" },
    { kind: "add", text: "+    assert client.get('/api/invoices/export').status_code == 401" },
  ];
  const checks = [
    ["Tenant RLS scope (user.tenant_id)", "Evidenced · L7"],
    ["Unauthenticated HTTP 401 guard", "Evidenced · L5, L10"],
    ["CSV formula injection escaped", "Evidenced · L8"],
    ["Hardcoded secrets & raw SQL scan", "0 Findings"],
    ["Out-of-scope file modifications", "0 Violations"],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-forest-deep/95 p-5 shadow-panel">
        <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-paper-300/80">
          <span>Diff Submission · git diff main..agent/u5-export</span>
          <span className="text-go-light">+2 files</span>
        </div>
        <div className="relative space-y-1 overflow-hidden rounded-xl border border-white/10 bg-black/35 p-3.5 font-mono text-[11.5px] leading-5">
          {/* Animated emerald optical verification sweep */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-go-light/20 to-transparent"
            animate={{ y: ["-20%", "360%"] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
          />
          {diffLines.map((l, i) => (
            <div
              key={i}
              className={cn(
                "truncate rounded px-2 py-0.5",
                l.kind === "add" ? "bg-go/25 text-paper-50" : "text-sig-light",
              )}
            >
              {l.text}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper-50 p-6 text-ink shadow-panel">
        <div>
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3">
            <span>Automated Gate Verdict · Unit U5</span>
            <span className="text-go font-semibold">Policy: Supervised</span>
          </div>
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-go/40 bg-go-tint px-4 py-2 text-go"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-serif text-[26px] font-medium leading-none">VERDICT: PASS</span>
          </motion.div>
          <div className="mt-5 divide-y divide-line border-t border-line">
            {checks.map(([label, meta], idx) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.14 + idx * 0.08 }}
                className="flex items-center justify-between gap-2 py-2.5 text-[13px]"
              >
                <span className="text-ink-2">{label}</span>
                <span className="font-mono text-[11px] font-semibold text-go">{meta}</span>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-go px-4 py-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white">
          Unit U5 Verified &amp; Stamped · Ready for Production Merge
        </div>
      </div>
    </div>
  );
}

export default function LiveWalkthrough() {
  const [stageIdx, setStageIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setStageIdx((i) => (i + 1) % STAGES.length);
    }, 6000);
    return () => clearInterval(id);
  }, [playing]);

  const stage = STAGES[stageIdx];

  return (
    <section
      id="walkthrough-film"
      aria-label="Interactive live system walkthrough"
      className="grid-paper-dark relative overflow-hidden border-y border-white/10 bg-forest-deep py-20 text-paper-50 md:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(168,131,70,0.12) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(22,91,66,0.14) 0%, transparent 48%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 md:px-10">
        {/* Top Stage Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-forest/85 p-1 backdrop-blur-md"
            role="tablist"
            aria-label="System walkthrough stages"
          >
            {STAGES.map((s, i) => {
              const on = i === stageIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setStageIdx(i);
                    setPlaying(false);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-all",
                    on
                      ? "bg-sig text-white shadow-sm"
                      : "text-paper-200/75 hover:bg-white/10 hover:text-paper-50",
                  )}
                >
                  <span>{s.num}</span>
                  <span>{s.tab}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-2 rounded-full border border-white/12 bg-forest/80 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper-200 sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-go-light" />
              Meridian Control Plane · Zero-Collision Execution
            </span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pause walkthrough auto-advance" : "Resume walkthrough auto-advance"}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 font-mono text-[10px] uppercase tracking-wider text-paper-100 transition-colors hover:border-sig-light"
            >
              {playing ? <Pause className="h-3 w-3 text-sig-light" /> : <Play className="h-3 w-3 text-go-light" />}
              {playing ? "Auto" : "Paused"}
            </button>
          </div>
        </div>

        {/* Stage Heading */}
        <AnimatePresence mode="wait">
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8"
          >
            <div className="flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
              <stage.icon className="h-3.5 w-3.5" />
              <span>{stage.eyebrow}</span>
            </div>
            <h2 className="display mt-2 max-w-4xl text-[32px] text-paper-50 sm:text-[42px] lg:text-[48px]">
              {stage.headline}
            </h2>
            <p className="mt-2.5 max-w-2xl text-[14.5px] leading-7 text-paper-200/80">{stage.sub}</p>

            {/* Interactive Stage Canvas */}
            <div className="mt-8">
              {stageIdx === 0 && <VaultStageView />}
              {stageIdx === 1 && <GraphStageView />}
              {stageIdx === 2 && <DispatchStageView />}
              {stageIdx === 3 && <GateStageView />}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Stage Progress Track */}
        <div className="mt-7 grid grid-cols-4 gap-2">
          {STAGES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setStageIdx(i);
                setPlaying(false);
              }}
              aria-label={`Jump to stage ${s.num}: ${s.tab}`}
              className="group relative h-1.5 overflow-hidden rounded-full bg-white/12"
            >
              <motion.div
                key={`${s.id}-${stageIdx === i ? "on" : "off"}-${playing}`}
                className={cn("h-full rounded-full", i < stageIdx ? "bg-go-light" : "bg-sig-light")}
                initial={{ width: i < stageIdx ? "100%" : "0%" }}
                animate={{ width: i < stageIdx ? "100%" : i === stageIdx ? "100%" : "0%" }}
                transition={{ duration: i === stageIdx && playing ? 6 : 0.3, ease: "linear" }}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
