import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Cpu,
  Network,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CountUp } from "@/components/common/Numbers";
import { CoreFallback } from "@/components/three/CoreFallback";
import { useAuth } from "@/context/AuthContext";
import { DEMO_MODE } from "@/lib/env";
import { cn } from "@/lib/utils";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

const CHAPTERS = [
  {
    id: "overview",
    num: "01",
    tab: "Overview",
    eyebrow: "Archon · Engineering Control Plane for AI Coding Agents",
    headline: (
      <>
        Plan, dispatch, and verify{" "}
        <span className="italic text-sig-light">parallel</span> coding agents.
      </>
    ),
    body: "Claude Code, Codex CLI, and Cursor write code fast—but collide when editing shared repositories without a common contract or merge proof. Archon plans the spec, assigns collision-free task waves, and audits every returned diff.",
    howToTitle: "How Archon Orchestrates Delivery",
    howToSteps: [
      "Ground a plain-English goal in your Context Vault ADRs & AGENTS.md",
      "Decompose into parallel DAG waves with strict per-unit file ownership",
      "Audit every returned git diff at the deterministic Review Gate before merge",
    ],
    command: "Intent -> Vault Spec -> Parallel DAG Waves -> Review Gate -> Merge",
    icon: Compass,
    cta: { label: "Open Live Console", to: "/app" },
  },
  {
    id: "charter",
    num: "02",
    tab: "Vault & Spec",
    eyebrow: "Stage 01 · Context Vault & Specification Charter",
    headline: (
      <>
        Replace vague prompts with a{" "}
        <span className="italic text-sig-light">grounded</span> charter.
      </>
    ),
    body: "Store Architecture Decision Records, API error envelopes, and security runbooks in the Context Vault. Archon retrieves matching standards and compiles a checkable Specification Charter plus one repository AGENTS.md.",
    howToTitle: "What Stage 01 Produces",
    howToSteps: [
      "BM25-ranked citations straight from your team's Context Vault records",
      "Explicit Objective, Non-Goals, Constraints, and machine-checkable criteria",
      "One-click AGENTS.md compiled for Claude Code, Codex CLI, and Cursor",
    ],
    command: "POST /api/ai/spec  ·  Cited Vault ADRs  ·  AGENTS.md Ready",
    icon: BookOpenCheck,
    cta: { label: "Create a Mission", to: "/app/missions/new" },
  },
  {
    id: "waves",
    num: "03",
    tab: "Parallel DAG",
    eyebrow: "Stage 02 · Zero-Collision Parallel Work Graph",
    headline: (
      <>
        Run multiple agents in{" "}
        <span className="italic text-sig-light">zero-collision</span> waves.
      </>
    ),
    body: "Archon breaks your charter into 6–12 dependency-ordered work units. Units in the same wave own disjoint file globs, explicit verify commands, and upfront token caps—eliminating merge conflicts by construction.",
    howToTitle: "What Stage 02 Produces",
    howToSteps: [
      "Cycle-free DAG grouped into parallel execution waves & critical path",
      "Automatic file-scope collision detection across concurrent wave units",
      "Surgical CLI & IDE dispatch prompts per unit or per ready wave",
    ],
    command: "Wave 1 (U1, U2, U3) -> Wave 2 (U4, U5, U6) -> Wave 3 (U7, U8)",
    icon: Network,
    cta: { label: "Explore Sample Blueprints", to: "/app/blueprints" },
  },
  {
    id: "gate",
    num: "04",
    tab: "Review Gate",
    eyebrow: "Stage 03 · Deterministic Diff Review Gate",
    headline: (
      <>
        Nothing merges on an agent&apos;s{" "}
        <span className="italic text-sig-light">word alone</span>.
      </>
    ),
    body: "Paste any git diff or agent snippet into the Review Gate. Archon checks every acceptance criterion against changed lines, flags leaked secrets, raw SQL concatenation, and out-of-scope edits, and stamps PASS or FAIL.",
    howToTitle: "What Stage 03 Produces",
    howToSteps: [
      "Criterion-by-criterion diff verification with line-level evidence",
      "Automated scan for hardcoded keys, SQL injection, TODOs & missing tests",
      "One-click Remediation Prompt for your agent when changes are required",
    ],
    command: "VERDICT: PASS  ·  0 Secrets  ·  0 SQLi  ·  Scope & Tests Verified",
    icon: ShieldCheck,
    cta: { label: "Try the Review Gate", to: "/app/review" },
  },
];

export default function HeroScrollShowcase({ metrics }) {
  const { user } = useAuth();
  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [hoveredUnit, setHoveredUnit] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);

  // Gentle auto-tour across the 4 architectural camera stops until the user clicks a stage
  useEffect(() => {
    if (!autoCycle) return undefined;
    const id = setInterval(() => {
      setChapterIdx((i) => (i + 1) % CHAPTERS.length);
    }, 6500);
    return () => clearInterval(id);
  }, [autoCycle]);

  const selectChapter = useCallback((idx) => {
    setAutoCycle(false);
    setChapterIdx(idx);
  }, []);

  const handleHover = useCallback((unit) => {
    setHoveredUnit((prev) => {
      const prevKey = prev?.key || null;
      const nextKey = unit?.key || null;
      return prevKey === nextKey ? prev : unit;
    });
  }, []);

  const handleSelectUnit = useCallback((u) => {
    setAutoCycle(false);
    setSelectedUnit((prev) => (prev?.key === u.key ? null : u));
  }, []);

  const cameraProgress = chapterIdx / (CHAPTERS.length - 1);
  const active = CHAPTERS[chapterIdx] || CHAPTERS[0];
  const inspected = hoveredUnit || selectedUnit;
  const consoleEntry = user || DEMO_MODE ? active.cta.to : "/sign-in";

  return (
    <section
      id="hero-3d"
      className="relative flex min-h-[94svh] flex-col justify-between overflow-hidden bg-forest-deep text-paper-50"
      aria-label="Archon Platform Overview and Interactive 3D Architecture"
    >
      {/* Atmospheric depth lighting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 72% 46%, rgba(168,131,70,0.16) 0%, rgba(22,91,66,0.12) 32%, rgba(8,17,14,0.96) 72%)",
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-forest-deep/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest-deep via-forest-deep/75 to-transparent" />

      {/* Live 3D WebGL Architectural Stage (zero scroll-hijack lag) */}
      <div className="absolute inset-0 z-0 opacity-90 lg:opacity-100">
        <Suspense fallback={<CoreFallback chapter={chapterIdx} />}>
          <HeroScene
            className="h-full w-full"
            scrollProgress={cameraProgress}
            chapter={chapterIdx}
            paused={false}
            hoveredKey={inspected?.key || null}
            onHover={handleHover}
            onSelect={handleSelectUnit}
          />
        </Suspense>
      </div>

      {/* Left gradient vignette keeping typography razor-sharp */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full bg-gradient-to-r from-forest-deep/95 via-forest-deep/80 to-transparent lg:w-[54%]" />

      {/* Foreground Content */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between px-5 pb-6 pt-24 md:px-10 md:pb-8 md:pt-28">
        {/* Top Interactive 4-Stage Architecture Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-forest-deep/80 p-1 backdrop-blur-md"
            role="tablist"
            aria-label="Architecture stages"
          >
            {CHAPTERS.map((ch, idx) => {
              const on = idx === chapterIdx;
              return (
                <button
                  key={ch.id}
                  id={`hero-stage-tab-${ch.id}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => selectChapter(idx)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-all",
                    on
                      ? "bg-sig text-white shadow-sm"
                      : "text-paper-200/75 hover:bg-white/10 hover:text-paper-50",
                  )}
                >
                  <span className={cn("opacity-75", on && "opacity-100")}>{ch.num}</span>
                  <span>{ch.tab}</span>
                </button>
              );
            })}
          </div>

          <a
            href="#walkthrough-film"
            className="inline-flex items-center gap-2 rounded-full border border-sig/40 bg-forest-deep/80 px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-wider text-sig-light backdrop-blur-md transition-colors hover:border-sig-light hover:text-paper-50"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-go-light" />
            Fullscreen Live Walkthrough Below
            <ArrowDown className="h-3 w-3" />
          </a>
        </div>

        {/* Center Split: Narrative & Step Card on Left + 3D Node Inspector on Right */}
        <div className="my-auto grid items-center gap-8 py-6 lg:grid-cols-[minmax(0,540px)_1fr]">
          <div className="pointer-events-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-px w-8 bg-sig-light" />
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-sig-light">
                    {active.eyebrow}
                  </span>
                </div>

                <h1 className="display text-[38px] text-paper-50 sm:text-[48px] lg:text-[56px]">
                  {active.headline}
                </h1>

                <p className="mt-3.5 max-w-xl text-[14.5px] leading-7 text-paper-200/90 md:text-[15.5px]">
                  {active.body}
                </p>

                {/* Structured Operator Pipeline Card */}
                <div className="mt-5 rounded-2xl border border-white/15 bg-forest-deep/88 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sig-light">
                      <active.icon className="h-3.5 w-3.5" /> {active.howToTitle}
                    </span>
                    <span className="font-mono text-[10px] text-paper-300/70">
                      View {active.num} / 04
                    </span>
                  </div>
                  <ol className="mt-3 space-y-2">
                    {active.howToSteps.map((step, i) => (
                      <li key={step} className="flex items-start gap-2.5 text-[13px] leading-5 text-paper-100/95">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-sig/30 font-mono text-[9.5px] font-semibold text-sig-light">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-black/40 px-3 py-2 font-mono text-[11px] text-sig-light">
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-go-light" />
                    <span className="truncate">{active.command}</span>
                  </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    id="hero-open-console-btn"
                    to={consoleEntry}
                    className="btn h-11 bg-paper-50 px-6 text-[14px] font-semibold text-forest hover:bg-sig-tint"
                  >
                    {active.cta.label} <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <a
                    id="hero-explore-demos-btn"
                    href="#demo-samples"
                    className="btn h-11 border border-white/20 bg-white/10 px-5 text-[13.5px] text-paper-50 backdrop-blur-md hover:border-sig-light hover:bg-white/15"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sig-light" /> Interactive Demo Samples
                  </a>
                  <a
                    href="#how-to-create"
                    className="btn h-11 px-3 text-[13px] text-paper-200/85 hover:text-sig-light"
                  >
                    5-Step Guide <ArrowDown className="h-3.5 w-3.5" />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right-side floating 3D Unit Inspection HUD */}
          <div className="hidden flex-col items-end justify-end self-end lg:flex">
            <AnimatePresence mode="wait">
              {inspected ? (
                <motion.div
                  key={inspected.key}
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  className="pointer-events-auto w-80 rounded-2xl border border-sig/45 bg-forest-deep/92 p-4 shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-mono text-[11px] font-semibold text-sig-light">
                      <Cpu className="h-3.5 w-3.5" /> {inspected.key} · Wave {inspected.wave + 1}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-paper-100">
                      {inspected.agent}
                    </span>
                  </div>
                  <div className="mt-2 font-serif text-xl text-paper-50">{inspected.title}</div>
                  <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[10.5px] text-paper-200/80">
                    <span>Scope: {inspected.files}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-go-light" />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-full border border-white/15 bg-forest-deep/80 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-paper-200/85 backdrop-blur-md"
                >
                  Click stages above to focus 3D camera · Hover any unit strip
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Telemetry Bar */}
        <div className="pointer-events-auto border-t border-white/15 pt-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ["Active Builders", metrics.builders, "across 6 engineering guilds"],
              ["Verified Blueprints", metrics.blueprints, "1-click mission templates"],
              ["Gated Merges", metrics.verified_merges, "zero file-scope collisions"],
              ["First-Pass Rate", 89, "% acceptance check parity"],
            ].map(([label, val, sub]) => (
              <div key={label}>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-paper-300/70">{label}</div>
                <div className="mt-0.5 font-serif text-[26px] leading-none text-paper-50 md:text-[32px]">
                  <CountUp value={val} />
                  {label === "First-Pass Rate" && <span className="text-[18px] text-sig-light">%</span>}
                </div>
                <div className="mt-0.5 text-[11px] text-paper-300/65">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
