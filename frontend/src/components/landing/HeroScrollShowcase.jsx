import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Cpu,
  Network,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { useModal } from "@/hooks/useModal";
import { CountUp } from "@/components/common/Numbers";
import { CoreFallback } from "@/components/three/CoreFallback";
import { useAuth } from "@/context/AuthContext";
import { SHOWCASE_VIDEOS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

const CHAPTERS = [
  {
    id: "overview",
    num: "01",
    tab: "What Is Archon",
    eyebrow: "Archon · Mission Control for AI Coding Agents",
    headline: (
      <>
        Autonomous code,
        <br />
        governed with <span className="italic text-sig-light">institutional</span> precision.
      </>
    ),
    body: "Coding agents like Claude Code, Codex CLI, and Cursor write code fast—but struggle with shared scope, parallel coordination, and merge proof. Archon is the orchestration layer above them.",
    howToTitle: "The 3-Step Operator Loop",
    howToSteps: [
      "Ground your intent in the Context Vault & compile a spec charter",
      "Decompose into collision-free parallel waves for your agents",
      "Audit every returned diff at the deterministic Review Gate",
    ],
    command: "Intent -> Spec Charter -> Parallel DAG Waves -> Review Gate -> Merge",
    icon: Compass,
    cta: { label: "Open the Console", to: "/app" },
  },
  {
    id: "charter",
    num: "02",
    tab: "Vault & Spec",
    eyebrow: "How To Use · Step 01 · Context Vault & Specification",
    headline: (
      <>
        Start with ground truth,
        <br />
        not a <span className="italic text-sig-light">vague</span> prompt.
      </>
    ),
    body: "Save your Architecture Decision Records, API envelopes, and security runbooks in the Context Vault. Enter one sentence of intent—Archon retrieves matching records and compiles a falsifiable Charter + AGENTS.md.",
    howToTitle: "How you run Step 01",
    howToSteps: [
      "Add ADRs & conventions in Context Vault (or compile AGENTS.md)",
      "Describe the outcome in New Mission & click Sharpen to tighten scope",
      "Stream a verified Charter with objective, non-goals & checkable criteria",
    ],
    command: "POST /api/ai/spec  ·  100% Vault-grounded citations  ·  AGENTS.md ready",
    icon: BookOpenCheck,
    cta: { label: "Try New Mission", to: "/app/missions/new" },
  },
  {
    id: "waves",
    num: "03",
    tab: "Parallel Waves",
    eyebrow: "How To Use · Step 02 · Work Graph & Agent Dispatch",
    headline: (
      <>
        Dispatch agents in
        <br />
        <span className="italic text-sig-light">zero-collision</span> waves.
      </>
    ),
    body: "Archon turns your charter into a cycle-free DAG of 5–12 agent-sized work units. Each strip owns exclusive file paths, a verify command, a token budget, and routes to Claude Code, Codex CLI, or Cursor.",
    howToTitle: "How you run Step 02",
    howToSteps: [
      "Click Plan Work Graph to compute parallel waves & critical path",
      "Copy any unit brief or dispatch an entire wave with one click",
      "Track live progress across the DAG canvas & Execution Board",
    ],
    command: "Wave 1: U1 + U2 + U8 (parallel)  ->  Wave 2: U3 + U4 + U5 + U9  ->  Wave 3",
    icon: Network,
    cta: { label: "Browse Blueprints", to: "/app/blueprints" },
  },
  {
    id: "gate",
    num: "04",
    tab: "Review Gate",
    eyebrow: "How To Use · Step 03 · Deterministic Review Gate",
    headline: (
      <>
        Nothing merges on an
        <br />
        agent&apos;s <span className="italic text-sig-light">word alone</span>.
      </>
    ),
    body: "Paste any branch diff or agent output into the Review Gate. Archon evaluates every acceptance criterion against concrete line evidence, flags leaked secrets, SQLi, or missing tests, and stamps PASS, NEEDS CHANGES, or FAIL.",
    howToTitle: "How you run Step 03",
    howToSteps: [
      "Select the mission unit and paste `git diff main...agent/branch`",
      "Inspect criterion-by-criterion evidence & security audit findings",
      "Mark unit Verified on PASS—or copy the remediation brief on FAIL",
    ],
    command: "VERDICT: PASS  ·  0 secrets  ·  0 SQLi  ·  All acceptance checks evidenced",
    icon: ShieldCheck,
    cta: { label: "Open Review Gate", to: "/app/review" },
  },
];

export default function HeroScrollShowcase({ metrics }) {
  const { user } = useAuth();
  const containerRef = useRef(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [manualOverride, setManualOverride] = useState(null);
  const [paused, setPaused] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  useModal(filmOpen, () => setFilmOpen(false));
  const [hoveredUnit, setHoveredUnit] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 1024 : true));

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!isDesktop) return;
    setManualOverride(null);
    setScrollProgress(latest);
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(latest * CHAPTERS.length * 0.999));
    setChapterIdx(idx);
  });

  const jumpToChapter = useCallback(
    (idx) => {
      const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
      setChapterIdx(clamped);
      const targetProgress = clamped / (CHAPTERS.length - 1);
      if (isDesktop && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const scrollable = Math.max(1, containerRef.current.offsetHeight - window.innerHeight);
        window.scrollTo({ top: top + scrollable * targetProgress, behavior: "smooth" });
      } else {
        setManualOverride(targetProgress);
        setScrollProgress(targetProgress);
      }
    },
    [isDesktop],
  );

  const effectiveProgress = manualOverride !== null ? manualOverride : scrollProgress;
  const active = CHAPTERS[chapterIdx] || CHAPTERS[0];
  const inspected = hoveredUnit || selectedUnit;

  return (
    <section
      id="hero-3d"
      ref={containerRef}
      className="relative bg-forest-deep text-paper-50 lg:h-[340vh]"
      aria-label="Interactive 3D Platform Overview and Walkthrough"
    >
      <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden lg:sticky lg:top-0 lg:h-[100svh]">
        {/* Atmospheric depth lighting */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 72% 46%, rgba(168,131,70,0.16) 0%, rgba(22,91,66,0.12) 32%, rgba(8,17,14,0.96) 72%)",
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-forest-deep/90 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-forest-deep via-forest-deep/75 to-transparent" />

        {/* Live 3D WebGL Architectural Stage */}
        <div className="absolute inset-0 z-0 opacity-95 lg:opacity-100">
          <Suspense fallback={<CoreFallback chapter={chapterIdx} />}>
            <HeroScene
              className="h-full w-full"
              scrollProgress={effectiveProgress}
              chapter={chapterIdx}
              paused={paused}
              hoveredKey={inspected?.key || null}
              onHover={setHoveredUnit}
              onSelect={(u) => setSelectedUnit((prev) => (prev?.key === u.key ? null : u))}
            />
          </Suspense>
        </div>

        {/* Left vignette so editorial typography always stays razor-legible without dimming the 3D scene on the right */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full bg-gradient-to-r from-forest-deep/92 via-forest-deep/72 to-transparent lg:w-[50%]" />

        {/* Main Content Foreground */}
        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between px-5 pb-4 pt-20 md:px-10 md:pb-5 md:pt-[84px]">
          {/* Top Bar: Interactive 4-Chapter Stepper + Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-forest-deep/75 p-1 backdrop-blur-md">
              {CHAPTERS.map((ch, idx) => {
                const on = idx === chapterIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-all",
                      on
                        ? "bg-sig text-white shadow-sm"
                        : "text-paper-200/75 hover:bg-white/10 hover:text-paper-50",
                    )}
                  >
                    <span className={cn("opacity-75", on && "opacity-100")}>{ch.num}</span>
                    <span className="hidden sm:inline">{ch.tab}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-forest-deep/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-paper-100 backdrop-blur-md transition-colors hover:border-sig-light"
              >
                {paused ? <Play className="h-3 w-3 text-sig-light" /> : <Pause className="h-3 w-3 text-sig-light" />}
                <span className="hidden sm:inline">{paused ? "Resume 3D" : "Live 3D"}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-sig/40 bg-sig/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-sig-light backdrop-blur-md transition-colors hover:bg-sig/25 hover:text-paper-50"
              >
                <Play className="h-3 w-3" /> Keynote Film (0:14)
              </button>
            </div>
          </div>

          {/* Center Row: Scroll-Driven Narrative on Left + Interactive 3D Unit HUD on Right */}
          <div className="my-auto grid grid-cols-[minmax(0,1fr)] items-center gap-6 py-3 lg:grid-cols-[minmax(0,515px)_1fr]">
            <div className="pointer-events-auto min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mb-2.5 flex items-center gap-3">
                    <span className="h-px w-8 shrink-0 bg-sig-light" />
                    <span className="min-w-0 font-mono text-[10px] uppercase leading-4 tracking-[0.18em] text-sig-light">
                      {active.eyebrow}
                    </span>
                  </div>

                  <h1 className="display text-[36px] text-paper-50 sm:text-[46px] lg:text-[52px]">
                    {active.headline}
                  </h1>

                  <p className="mt-3 max-w-lg text-[14px] leading-6 text-paper-200/85 md:text-[15px]">
                    {active.body}
                  </p>

                  {/* Compact "How To Use It" Walkthrough Card */}
                  <div className="mt-4 rounded-2xl border border-white/15 bg-forest-deep/85 p-3.5 backdrop-blur-md">
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light">
                        <active.icon className="h-3.5 w-3.5" /> {active.howToTitle}
                      </span>
                      <span className="font-mono text-[10px] text-paper-300/65">
                        Stage {active.num} / 04
                      </span>
                    </div>
                    <ol className="mt-2.5 space-y-1.5">
                      {active.howToSteps.map((step, i) => (
                        <li key={step} className="flex items-start gap-2 text-[12.5px] leading-5 text-paper-100/90">
                          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-sig/25 font-mono text-[9px] font-semibold text-sig-light">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-black/35 px-3 py-1.5 font-mono text-[10.5px] text-sig-light/95">
                      <Terminal className="h-3.5 w-3.5 shrink-0 text-go-light" />
                      <span className="truncate">{active.command}</span>
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link
                      to={user ? active.cta.to : "/sign-in"}
                      className="btn h-10 bg-paper-50 px-5 text-[13.5px] font-semibold text-forest hover:bg-sig-tint"
                    >
                      {active.cta.label} <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/app/missions/new"
                      className="btn h-10 border border-white/20 bg-white/10 px-4 text-[13px] text-paper-50 backdrop-blur-md hover:border-sig-light hover:bg-white/15"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-sig-light" /> Launch a Mission
                    </Link>
                    {chapterIdx < CHAPTERS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => jumpToChapter(chapterIdx + 1)}
                        className="btn h-10 px-3 text-[12px] text-paper-200/80 hover:text-sig-light"
                      >
                        Next Stage <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right-side floating 3D Inspection HUD */}
            <div className="hidden flex-col items-end justify-end self-end lg:flex">
              <AnimatePresence mode="wait">
                {inspected ? (
                  <motion.div
                    key={inspected.key}
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    className="pointer-events-auto w-80 rounded-2xl border border-sig/45 bg-forest-deep/90 p-4 shadow-2xl backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-mono text-[11px] font-semibold text-sig-light">
                        <Cpu className="h-3.5 w-3.5" /> {inspected.key} · Wave {inspected.wave + 1}
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-paper-100">
                        {inspected.agent}
                      </span>
                    </div>
                    <div className="mt-2 font-serif text-xl text-paper-50">{inspected.title}</div>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[10.5px] text-paper-200/75">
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
                    className="rounded-full border border-white/15 bg-forest-deep/75 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-paper-200/80 backdrop-blur-md"
                  >
                    Scroll to orbit 3D architecture · Hover any unit strip
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Telemetry Strip + Scroll Progress Rail */}
          <div className="pointer-events-auto border-t border-white/15 pt-4">
            <div className="mb-3 hidden h-1 w-full overflow-hidden rounded-full bg-white/10 lg:block">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sig via-sig-light to-go-light transition-all duration-150"
                style={{ width: `${Math.max(8, effectiveProgress * 100)}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ["Active Builders", metrics.builders, "across 6 guilds"],
                ["Shared Blueprints", metrics.blueprints, "verified playbooks"],
                ["Gated Merges", metrics.verified_merges, "zero-collision waves"],
                ["First-Pass Rate", 89, "% acceptance parity"],
              ].map(([label, val, sub]) => (
                <div key={label}>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-paper-300/65">{label}</div>
                  <div className="mt-0.5 font-serif text-[26px] leading-none text-paper-50 md:text-[32px]">
                    <CountUp value={val} />
                    {label === "First-Pass Rate" && <span className="text-[18px] text-sig-light">%</span>}
                  </div>
                  <div className="mt-0.5 text-[11px] text-paper-300/60">{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Keynote Film Modal */}
      <AnimatePresence>
        {filmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFilmOpen(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-forest-deep shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">Keynote Showcase</div>
                  <div className="font-serif text-xl text-paper-50">Archon · The Institutional Agentic Platform</div>
                </div>
                <button
                  type="button"
                  onClick={() => setFilmOpen(false)}
                  aria-label="Close film"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-paper-200 hover:border-sig-light hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <video
                src={SHOWCASE_VIDEOS.hero.src}
                poster={SHOWCASE_VIDEOS.hero.poster}
                controls
                autoPlay
                loop
                className="aspect-video w-full object-cover"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
