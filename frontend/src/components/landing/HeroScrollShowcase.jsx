import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Cpu } from "lucide-react";
import { CoreFallback } from "@/components/three/CoreFallback";
import { useAuth } from "@/context/AuthContext";
import { DEMO_MODE } from "@/lib/env";
import { cn } from "@/lib/utils";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

const CHAPTERS = [
  {
    id: "overview",
    tab: "Overview",
    summary: "Spec, parallel units, review",
    headline: "Plan, dispatch and verify parallel coding agents.",
    body: "Claude Code, Codex and Cursor write code quickly, then collide when they share a repository. Meridian writes the spec, splits it into units that don't touch the same files, and checks every diff before you merge.",
    cta: { label: "Open the console", to: "/app" },
  },
  {
    id: "charter",
    tab: "Vault and spec",
    summary: "Your conventions, cited",
    headline: "Start from a spec, not a vague prompt.",
    body: "Keep decision records, API error formats and runbooks in the Context Vault. Meridian pulls the ones that match, writes a spec with checkable acceptance criteria, and compiles your AGENTS.md.",
    cta: { label: "Create a mission", to: "/app/missions/new" },
  },
  {
    id: "waves",
    tab: "Work graph",
    summary: "Waves that don't share files",
    headline: "Run several agents at once without collisions.",
    body: "The spec becomes dependency-ordered units, each with its own files, verify commands and token estimate. Units in the same wave can run side by side, and overlaps are flagged before you dispatch.",
    cta: { label: "Browse blueprints", to: "/app/blueprints" },
  },
  {
    id: "gate",
    tab: "Review gate",
    summary: "Diffs checked before merge",
    headline: "Nothing merges on an agent's word alone.",
    body: "Paste a diff. Meridian checks each acceptance criterion against the changed lines, looks for leaked secrets, unsafe SQL and out-of-scope edits, and returns pass, needs changes or fail.",
    cta: { label: "Try the review gate", to: "/app/review" },
  },
];

export default function HeroScrollShowcase() {
  const { user } = useAuth();
  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [hoveredUnit, setHoveredUnit] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);

  // Gentle auto-tour across the 4 camera stops until the user clicks a stage
  useEffect(() => {
    if (!autoCycle || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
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
      aria-label="Meridian Platform Overview and Interactive 3D Architecture"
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
      <div className="absolute inset-0 z-0 opacity-25 lg:left-[24%] lg:opacity-100">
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
      <div className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full bg-gradient-to-r from-forest-deep/95 via-forest-deep/80 to-transparent lg:w-[62%]" />

      {/* Foreground Content */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between gap-10 px-5 pb-6 pt-28 md:px-10 md:pb-8 md:pt-32">
        <div className="my-auto grid grid-cols-1 items-end gap-8 lg:grid-cols-[minmax(0,600px)_minmax(0,1fr)]">
          <div className="pointer-events-auto min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                id="hero-stage-panel"
                role="tabpanel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="min-h-[300px] sm:min-h-[330px] lg:min-h-[380px]"
              >
                <h1 className="display text-balance text-[44px] text-paper-50 sm:text-[60px] lg:text-[72px]">
                  {active.headline}
                </h1>
                <p className="mt-5 max-w-[34rem] text-[15.5px] leading-7 text-paper-200/90 md:text-[17px] md:leading-8">
                  {active.body}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                id="hero-open-console-btn"
                to={consoleEntry}
                className="btn h-12 bg-paper-50 px-7 text-[14.5px] font-semibold text-forest hover:bg-sig-tint"
              >
                {active.cta.label} <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a
                id="hero-explore-demos-btn"
                href="#demo-samples"
                className="btn h-12 border border-white/20 bg-white/10 px-6 text-[14px] text-paper-50 backdrop-blur-md hover:border-sig-light hover:bg-white/15"
              >
                See sample missions
              </a>
            </div>
          </div>

          {/* Details for the unit under the pointer in the 3D scene */}
          <div className="hidden flex-col items-end justify-end self-end lg:flex">
            <AnimatePresence mode="wait">
              {inspected && (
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
                      <Cpu className="h-3.5 w-3.5" /> {inspected.key}, wave {inspected.wave + 1}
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
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* The four stages, in order. Selecting one moves the camera. */}
        <div
          className="pointer-events-auto grid grid-cols-2 gap-x-4 lg:grid-cols-4 lg:gap-x-6"
          role="tablist"
          aria-label="Stages of a mission"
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
                aria-controls="hero-stage-panel"
                onClick={() => selectChapter(idx)}
                className={cn(
                  "border-t-2 pb-2 pt-3 text-left transition-colors",
                  on ? "border-sig-light text-paper-50" : "border-white/15 text-paper-300/70 hover:border-white/40 hover:text-paper-50",
                )}
              >
                <span className="block text-[14px] font-semibold">{ch.tab}</span>
                <span className="mt-0.5 block text-[12.5px] leading-5 opacity-80">{ch.summary}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
