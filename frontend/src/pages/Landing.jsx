import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  FileCode2,
  GitFork,
  GitMerge,
  Heart,
  Layers,
  MessageSquare,
  Network,
  Rocket,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { useModal } from "@/hooks/useModal";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import HeroScrollShowcase from "@/components/landing/HeroScrollShowcase";
import VideoShowcase from "@/components/common/VideoShowcase";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/common/Motion";
import { useAuth } from "@/context/AuthContext";
import {
  EDITORIAL_GALLERY,
  MISSION_SAMPLE_PRESETS,
  SHOWCASE_VIDEOS,
  WORKFLOW_STEPS,
} from "@/lib/constants";
import { DEMO_MODE } from "@/lib/env";
import { api } from "@/lib/api";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const USE_CASES = [
  {
    icon: Network,
    tag: "Use Case 01 · Parallel Feature Delivery",
    title: "Split Full-Stack Features Across Multiple Agents",
    problem: "Running 3 agents on one feature without strict file boundaries causes colliding edits and broken shared types.",
    solution: "Archon locks shared OpenAPI/Zod contracts in Wave 1, then dispatches backend, UI, and test units in parallel waves with 0% path overlap.",
    outcome: "-48% token spend · 0 merge conflicts",
  },
  {
    icon: GitMerge,
    tag: "Use Case 02 · Legacy Migrations",
    title: "Port Frameworks & APIs With Contract Parity",
    problem: "Large migrations (Express -> Fastify, REST -> tRPC, JS -> TypeScript) stall when one giant prompt loses context halfway through.",
    solution: "Decompose routes into bounded units with golden fixture checks and canary rollback rules verified per unit before cutover.",
    outcome: "100% endpoint parity · <30s rollback",
  },
  {
    icon: ShieldCheck,
    tag: "Use Case 03 · Security & FinTech Guardrails",
    title: "Block Leaked Keys, Raw SQL & Missing Auth",
    problem: "Agents occasionally leave debug statements, swallow exceptions, forget tenant filters, or hardcode test secrets.",
    solution: "Every returned git diff passes through the deterministic Review Gate checking acceptance criteria, secret hygiene, and SQL safety.",
    outcome: "89% first-pass merge readiness",
  },
  {
    icon: FileCode2,
    tag: "Use Case 04 · Living Repo Standards",
    title: "Compile One Verifiable AGENTS.md From Team ADRs",
    problem: "Hand-edited READMEs drift within weeks, causing Claude Code, Codex, and Cursor to invent conflicting patterns.",
    solution: "Store ADRs, error envelopes, and runbooks in the Context Vault and compile one canonical AGENTS.md for your repository root.",
    outcome: "100% cited specs across every agent",
  },
];

const GOVERNANCE_SPECS = [
  ["Execution Model", "Archon is the planning, dispatch, and verification control plane. Your coding agents continue running locally in your own terminal or IDE."],
  ["Universal Agent Support", "Generates clean markdown briefs and CLI invocations tailored for Claude Code, Codex CLI, Cursor Composer, Copilot, Gemini CLI, and Aider."],
  ["Zero-Key Local Mode + BYOK", "Runs out of the box with a domain-aware deterministic engine—connect your OpenRouter API key anytime for live frontier LLM routing."],
  ["Strict Tenant Isolation", "Every mission, DAG unit, Context Vault record, and Review Gate verdict is isolated per authenticated workspace via Postgres RLS."],
  ["Upfront Token Governance", "Each work unit carries an estimated token budget and tracks actual spend against your mission cap in real time."],
  ["Zero Model Training", "Private specifications, Context Vault ADRs, and repository diffs are never used to train models. Export or delete everything in one click."],
];

const FALLBACK_OVERVIEW = {
  metrics: { builders: 6455, blueprints: 183, verified_merges: 42890, active_guilds: 6 },
  featured_posts: [
    {
      id: "post-01",
      title: "Splitting a 400-File TypeScript Billing Service Across Four Agents Without Merge Conflicts",
      summary: "Breaking a legacy billing codebase into 11 scoped tasks with strict folder ownership so Claude Code and Codex run safely in parallel.",
      category: "Architecture",
      cover: "/images/eng-workspace-terminal.jpg",
      author: { name: "Elena Vance", role: "Staff Backend Engineer", initials: "EV" },
      likes: 148,
      comments: [{}, {}],
    },
    {
      id: "post-02",
      title: "Catching Hardcoded Keys and Missing Tenant Filters Before Code Review",
      summary: "Turning SOC2 and internal security checklists into repeatable Review Gate checks for every agent pull request.",
      category: "Security",
      cover: "/images/study-horology-gears.jpg",
      author: { name: "Marcus Osei", role: "Security Engineering Lead", initials: "MO" },
      likes: 119,
      comments: [{}],
    },
    {
      id: "post-04",
      title: "Measured Results: Parallel Work Graphs Cut Token Usage by 48% Across 84 Shipped Features",
      summary: "Data from 84 real engineering tasks comparing monolithic prompts against small, dependency-ordered agent units.",
      category: "Benchmarks",
      cover: "/images/study-prism-refraction.jpg",
      author: { name: "Kenji Takahashi", role: "Infrastructure Engineer", initials: "KT" },
      likes: 176,
      comments: [{}],
    },
  ],
  featured_blueprints: [
    { id: "bp-01", title: "Multi-Tenant Double-Entry Billing Ledger", category: "Financial Systems", cover: "/images/blueprint-ledger.jpg", waves: 4, units_count: 9, stars: 342, forks: 89, stack: ["TypeScript", "PostgreSQL", "FastAPI"] },
    { id: "bp-02", title: "Enterprise SAML 2.0 & SCIM Directory Sync", category: "Security & Auth", cover: "/images/blueprint-security.jpg", waves: 3, units_count: 8, stars: 287, forks: 74, stack: ["Next.js", "PostgreSQL", "Clerk"] },
    { id: "bp-03", title: "On-Call Incident Timeline & Shift Handoff", category: "Infrastructure", cover: "/images/compute-sanctuary.jpg", waves: 3, units_count: 10, stars: 231, forks: 63, stack: ["Python", "FastAPI", "React"] },
    { id: "bp-04", title: "Event Streaming & Dead-Letter Replay Pipeline", category: "Distributed Systems", cover: "/images/blueprint-distributed.jpg", waves: 4, units_count: 11, stars: 418, forks: 112, stack: ["Go", "PostgreSQL", "Redis"] },
    { id: "bp-05", title: "Internal Knowledge Search & Citation Workbench", category: "Search & AI", cover: "/images/blueprint-knowledge.jpg", waves: 3, units_count: 7, stars: 195, forks: 49, stack: ["Python", "React", "Supabase"] },
    { id: "bp-06", title: "Design Token & Accessible Component Migration", category: "Frontend Systems", cover: "/images/blueprint-swarm.jpg", waves: 4, units_count: 9, stars: 264, forks: 81, stack: ["React", "Vite", "TypeScript"] },
  ],
  guilds: [
    { id: "guild-systems", name: "Distributed Systems", members: 1420, blueprints: 38, cover: "/images/study-node-display.jpg", lead: "Elena Vance" },
    { id: "guild-verification", name: "Security & Testing", members: 985, blueprints: 29, cover: "/images/study-brass-caliper.jpg", lead: "Marcus Osei" },
    { id: "guild-context", name: "Context & Docs", members: 1160, blueprints: 31, cover: "/images/study-walnut-library.jpg", lead: "Amara Patel" },
    { id: "guild-capital", name: "Financial & Billing Systems", members: 760, blueprints: 24, cover: "/images/study-bronze-inlay.jpg", lead: "Soren Lindqvist" },
    { id: "guild-craft", name: "Frontend & UI Systems", members: 1290, blueprints: 42, cover: "/images/glass-pavilion.jpg", lead: "Claire Beaumont" },
    { id: "guild-economics", name: "Performance & Cost", members: 840, blueprints: 19, cover: "/images/study-fluted-glass.jpg", lead: "Kenji Takahashi" },
  ],
};

/**
 * Full-screen edge-to-edge silent autoplay video section immediately below the Hero.
 * Automatically plays continuously in a loop with zero audio and zero pause controls.
 */
function FullScreenWalkthroughSection() {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const el = videoRef.current;
    if (!section || !el) return undefined;

    let visible = true;
    const forcePlay = () => {
      el.muted = true;
      el.defaultMuted = true;
      if (visible && el.paused) {
        el.play().catch(() => {});
      }
    };

    forcePlay();

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          forcePlay();
        } else if (!el.paused) {
          el.pause();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(section);
    el.addEventListener("pause", forcePlay);
    el.addEventListener("loadeddata", forcePlay);

    return () => {
      io.disconnect();
      el.removeEventListener("pause", forcePlay);
      el.removeEventListener("loadeddata", forcePlay);
    };
  }, []);

  return (
    <section
      id="walkthrough-film"
      ref={sectionRef}
      aria-label="Full-screen live product walkthrough video"
      className="relative h-[100svh] min-h-[560px] w-full overflow-hidden border-y border-white/10 bg-forest-deep select-none"
    >
      <video
        ref={videoRef}
        src={SHOWCASE_VIDEOS.hero.src}
        poster={SHOWCASE_VIDEOS.hero.poster}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        className="pointer-events-none h-full w-full select-none object-contain md:object-cover"
      />

      {/* Subtle non-interactive ambient framing indicator */}
      <div className="pointer-events-none absolute bottom-4 right-5 z-10 hidden items-center gap-2 rounded-full border border-white/15 bg-forest-deep/80 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper-200/90 backdrop-blur-md sm:inline-flex">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-go-light" />
        Live System Walkthrough · Continuous Silent Loop
      </div>
    </section>
  );
}

function UseCasesSection() {
  return (
    <section id="use-cases" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">What Is Archon &amp; Why Use It</span>
            </div>
            <h2 className="display text-[36px] text-ink sm:text-[48px] lg:text-[54px]">
              Turn chaotic agent runs into <span className="italic text-sig-deep">verifiable</span> software engineering.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="text-[15.5px] leading-8 text-ink-2">
              Archon does not replace Claude Code, Codex CLI, or Cursor—it sits directly above them as your{" "}
              <strong className="font-semibold text-ink">engineering control plane</strong>. Define what &ldquo;done&rdquo;
              means once, split work so concurrent agents never touch the same file, and audit every diff before merge.
            </p>
          </Reveal>
        </div>

        {/* Contrast Strip: Ad-hoc Prompts vs Archon Control Plane */}
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-stop/25 bg-stop-tint/45 p-6">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-stop">
              <ShieldAlert className="h-4 w-4" /> Without Archon · Uncoordinated Agent Prompts
            </div>
            <ul className="mt-4 space-y-2.5 text-[14px] leading-6 text-ink-2">
              <li>• Long monolithic chat prompts lose architectural conventions and rewrite unrelated files.</li>
              <li>• Running two or three agents in parallel causes overlapping edits and broken shared types.</li>
              <li>• Agents claim &ldquo;all tests pass&rdquo; while leaving hardcoded keys, empty catch blocks, or missing auth checks.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-go/30 bg-go-tint/50 p-6">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-go">
              <CheckCircle2 className="h-4 w-4" /> With Archon · Structured Multi-Agent Control Plane
            </div>
            <ul className="mt-4 space-y-2.5 text-[14px] leading-6 text-ink-2">
              <li>• Every mission compiles a Vault-cited Specification Charter and a shared repository <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[12px] text-ink">AGENTS.md</code>.</li>
              <li>• Cycle-free DAG waves assign exclusive file globs, verify commands, and token budgets per unit.</li>
              <li>• Deterministic Review Gate inspects unified diffs against criteria and blocks unsafe merges automatically.</li>
            </ul>
          </div>
        </div>

        {/* 4 Concrete Engineering Use Cases */}
        <StaggerGroup className="mt-10 grid gap-5 md:grid-cols-2">
          {USE_CASES.map((uc) => (
            <StaggerItem key={uc.title}>
              <div className="sheet-interactive flex h-full flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sig-deep">{uc.tag}</span>
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-sig-light">
                      <uc.icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="title mt-3 text-[25px] text-ink">{uc.title}</h3>
                  <p className="mt-3 text-[13.5px] leading-6 text-ink-3">
                    <strong className="font-semibold text-ink-2">Challenge:</strong> {uc.problem}
                  </p>
                  <p className="mt-2 text-[14px] leading-6 text-ink-2">
                    <strong className="font-semibold text-ink">How Archon solves it:</strong> {uc.solution}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5 font-mono text-[11px]">
                  <span className="text-go font-semibold">{uc.outcome}</span>
                  <Link to="/app" className="text-sig-deep hover:underline">
                    Open in Console →
                  </Link>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}

function StepByStepGuideSection() {
  const [activeStep, setActiveStep] = useState(0);
  const current = WORKFLOW_STEPS[activeStep] || WORKFLOW_STEPS[0];

  return (
    <section id="how-to-create" className="scroll-mt-20 border-b border-line bg-paper-100/75 py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Step-by-Step Creation Guide</span>
            </div>
            <h2 className="display text-[36px] text-ink sm:text-[48px]">
              How to design, decompose, and ship a mission in 5 steps.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/missions/new" className="btn-primary">
                Start Step 01 Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/app" className="btn-ghost">
                Explore Pre-Loaded Console
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[410px_minmax(0,1fr)]">
          {/* Left clickable 5-step rail */}
          <div className="space-y-2.5" role="tablist" aria-label="5-step creation workflow">
            {WORKFLOW_STEPS.map((s, idx) => {
              const on = idx === activeStep;
              return (
                <button
                  key={s.step}
                  id={`workflow-step-btn-${s.step}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveStep(idx)}
                  className={cn(
                    "group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200",
                    on
                      ? "border-forest bg-forest text-paper-50 shadow-card"
                      : "border-line bg-paper-50 text-ink hover:border-line-strong",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-semibold",
                      on ? "bg-sig text-white" : "bg-paper-100 text-ink-3 group-hover:text-ink",
                    )}
                  >
                    {s.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("font-serif text-[20px] leading-snug", on ? "text-paper-50" : "text-ink")}>
                        {s.title}
                      </span>
                      <span className={cn("font-mono text-[10px] uppercase tracking-wider", on ? "text-sig-light" : "text-ink-4")}>
                        {s.where}
                      </span>
                    </div>
                    <p className={cn("mt-1 line-clamp-2 text-[12.5px] leading-5", on ? "text-paper-200/80" : "text-ink-3")}>
                      {s.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right detailed visual & instructions card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={current.step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="sheet overflow-hidden"
            >
              <div className="grid h-full md:grid-cols-[1.12fr_1fr]">
                <div className="relative min-h-[280px] overflow-hidden bg-forest-deep">
                  <img src={current.image} alt={current.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 rounded-full bg-forest-deep/80 px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider text-sig-light backdrop-blur-md">
                    Step {current.step} of 05 · {current.where}
                  </div>
                </div>

                <div className="flex flex-col justify-between p-7 md:p-8">
                  <div>
                    <div className="label text-sig-deep">Deliverable · {current.deliverable}</div>
                    <h3 className="title mt-2.5 text-[32px] text-ink">{current.title}</h3>
                    <p className="mt-4 text-[14.5px] leading-7 text-ink-2">{current.summary}</p>

                    <div className="mt-6 rounded-xl border border-line bg-paper-100/70 p-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">Operator Action</div>
                      <p className="mt-1.5 text-[13px] leading-6 text-ink">
                        {activeStep === 0 && "Open Context Vault -> click 'Load Starter ADRs' or 'Add Record', then switch to the AGENTS.md tab and click Compile."}
                        {activeStep === 1 && "Open New Mission -> choose a sample preset or write your intent, click 'Sharpen', select stack & token cap, and click 'Create & Compile Spec'."}
                        {activeStep === 2 && "Review your streamed Specification Charter, adjust any acceptance checkboxes if needed, and click 'Plan Work Graph'."}
                        {activeStep === 3 && "Click 'Dispatch Next Ready Wave' for a combined wave markdown brief, or click any unit node to copy its Claude Code / Codex / Cursor command."}
                        {activeStep === 4 && "Open Review Gate -> select your unit (or click a sample diff), click 'Run Review Gate', and mark Verified on PASS."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                    <Link to={current.to} className="btn-primary btn-sm">
                      Open {current.where} <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={activeStep === 0}
                        onClick={() => setActiveStep((i) => Math.max(0, i - 1))}
                        className="btn-ghost btn-sm px-3"
                        aria-label="Previous step"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={activeStep === WORKFLOW_STEPS.length - 1}
                        onClick={() => setActiveStep((i) => Math.min(WORKFLOW_STEPS.length - 1, i + 1))}
                        className="btn-ghost btn-sm px-3"
                        aria-label="Next step"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function InteractiveDemoSamplesSection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState(MISSION_SAMPLE_PRESETS[0].id);
  const sample = MISSION_SAMPLE_PRESETS.find((s) => s.id === selectedId) || MISSION_SAMPLE_PRESETS[0];

  const openSampleInComposer = (preset) => {
    const draft = {
      title: preset.title,
      intent: preset.intent,
      constraints: preset.constraints,
      stack: preset.stack,
      autonomy: preset.autonomy,
      repo: preset.repo,
      budget_tokens: preset.budget_tokens,
    };
    if (user || DEMO_MODE) {
      navigate("/app/missions/new", { state: { draft } });
    } else {
      navigate("/sign-in", { state: { from: "/app/missions/new" } });
    }
  };

  return (
    <section id="demo-samples" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Interactive Demo Samples</span>
            </div>
            <h2 className="display text-[36px] text-ink sm:text-[48px]">
              Inspect real mission samples &amp; launch any template in one click.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="text-[15px] leading-7 text-ink-3">
              Not sure how to structure your first mission brief? Explore four complete production examples below—see the
              exact intent prompt, guardrails, and decomposed parallel waves, then launch straight into the Console.
            </p>
          </Reveal>
        </div>

        {/* Sample Selector Pills */}
        <div className="mt-9 flex flex-wrap gap-2">
          {MISSION_SAMPLE_PRESETS.map((p) => {
            const on = p.id === sample.id;
            return (
              <button
                key={p.id}
                id={`demo-sample-tab-${p.id}`}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={cn(
                  "rounded-full border px-4 py-2 text-left text-[13px] font-medium transition-all",
                  on
                    ? "border-forest bg-forest text-paper-50 shadow-sm"
                    : "border-line-strong bg-paper-50 text-ink-2 hover:border-ink/40 hover:text-ink",
                )}
              >
                <span className={cn("mr-2 font-mono text-[10.5px]", on ? "text-sig-light" : "text-sig-deep")}>
                  {p.badge.split(" · ")[0]}
                </span>
                {p.title}
              </button>
            );
          })}
        </div>

        {/* Active Sample Interactive Workbench Preview */}
        <div className="sheet mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-forest px-6 py-4 text-paper-50">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">{sample.badge}</div>
              <h3 className="font-serif text-[26px] leading-snug text-paper-50">{sample.title}</h3>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                id="launch-sample-mission-btn"
                type="button"
                onClick={() => openSampleInComposer(sample)}
                className="btn-signal btn-sm h-10 px-5 text-[13px]"
              >
                <Sparkles className="h-3.5 w-3.5" /> Load Sample in New Mission
              </button>
              <Link
                to="/app"
                className="btn btn-sm h-10 border border-white/20 bg-white/10 px-4 text-[13px] text-paper-50 hover:border-sig-light hover:bg-white/15"
              >
                <Rocket className="h-3.5 w-3.5 text-sig-light" /> Open Live Workspace
              </Link>
            </div>
          </div>

          <div className="grid gap-0 lg:grid-cols-[1.05fr_1.2fr]">
            {/* Left: Input Brief, Guardrails & Stack */}
            <div className="space-y-5 border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
              <div>
                <div className="label text-sig-deep">Why Teams Run This Mission</div>
                <p className="mt-1.5 text-[14px] leading-6 text-ink-2">{sample.useCase}</p>
              </div>

              <div>
                <div className="label mb-1.5 flex items-center gap-1.5 text-ink">
                  <ScrollText className="h-3.5 w-3.5 text-sig-deep" /> Input Intent Prompt
                </div>
                <div className="rounded-xl border border-line bg-paper-100/70 p-4 font-mono text-[12.5px] leading-6 text-ink">
                  &ldquo;{sample.intent}&rdquo;
                </div>
              </div>

              <div>
                <div className="label mb-1.5 text-ink">Constraints &amp; Security Invariants</div>
                <div className="rounded-xl border border-line bg-paper-50 p-3.5 text-[13px] leading-6 text-ink-2">
                  {sample.constraints}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {sample.stack.map((s) => (
                    <span key={s} className="chip">{s}</span>
                  ))}
                </div>
                <span className="font-mono text-[11.5px] text-ink-3">
                  Budget Cap: <strong className="text-ink">{formatTokens(sample.budget_tokens)} tok</strong>
                </span>
              </div>
            </div>

            {/* Right: Output Parallel Work Graph Preview */}
            <div className="bg-paper-100/45 p-6 sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <span className="label flex items-center gap-1.5 text-ink">
                  <Terminal className="h-3.5 w-3.5 text-sig-deep" /> Decomposed Parallel Work Graph Output
                </span>
                <span className="rounded-full bg-go-tint px-2.5 py-0.5 font-mono text-[10px] font-semibold text-go">
                  0% File Path Overlap
                </span>
              </div>

              <div className="space-y-3.5">
                {sample.sampleWaves.map((waveUnits, wi) => (
                  <div key={wi} className="rounded-2xl border border-line bg-paper-50 p-4 shadow-sm">
                    <div className="mb-2.5 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-wider">
                      <span className="font-semibold text-sig-deep">Wave {wi + 1} · Parallel Execution</span>
                      <span className="text-ink-4">{waveUnits.length} concurrent agent units</span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {waveUnits.map((unitLabel) => (
                        <div
                          key={unitLabel}
                          className="flex items-center gap-2 rounded-xl border border-line bg-paper-100/60 px-3 py-2 text-[12.5px] font-medium text-ink"
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full bg-go" />
                          <span className="truncate">{unitLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sig/30 bg-sig-tint/55 px-4 py-2.5 text-[12.5px] text-ink-2">
                <span>Every unit outputs a copy-ready agent brief + runnable verify command + Review Gate checklist.</span>
                <Link to="/app/review" className="font-mono text-[11px] font-semibold text-sig-deep hover:underline">
                  Test Review Gate →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function EditorialGallerySection() {
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(EDITORIAL_GALLERY.map((g) => g.category)))],
    [],
  );
  const [cat, setCat] = useState("All");
  const [expanded, setExpanded] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const filtered = useMemo(
    () => (cat === "All" ? EDITORIAL_GALLERY : EDITORIAL_GALLERY.filter((g) => g.category === cat)),
    [cat],
  );
  const visible = expanded ? filtered : filtered.slice(0, 8);

  useModal(lightboxIdx !== null, () => setLightboxIdx(null));
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i + 1) % filtered.length);
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i - 1 + filtered.length) % filtered.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, filtered.length]);

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <section id="gallery" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Systems &amp; Studio Archive · {EDITORIAL_GALLERY.length} Plates</span>
            </div>
            <h2 className="display text-[36px] text-ink sm:text-[48px]">
              Control-plane schematics, DAG topology &amp; studio studies.
            </h2>
          </Reveal>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => {
              const count = c === "All" ? EDITORIAL_GALLERY.length : EDITORIAL_GALLERY.filter((g) => g.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCat(c);
                    setExpanded(false);
                    setLightboxIdx(null);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                    cat === c
                      ? "bg-forest text-paper-50 shadow-sm"
                      : "border border-line-strong bg-paper-50 text-ink-3 hover:border-ink/40 hover:text-ink",
                  )}
                >
                  <span>{c}</span>
                  <span className={cn("font-mono text-[10px]", cat === c ? "text-sig-light" : "text-ink-4")}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group relative overflow-hidden rounded-2xl border border-line bg-paper-50 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-forest-deep">
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span className="absolute right-3 top-3 rounded-full bg-forest-deep/75 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper-100 backdrop-blur-md">
                  {item.category}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-serif text-[18.5px] text-ink">{item.title}</h3>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sig-deep" />
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-ink-3">{item.caption}</p>
              </div>
            </button>
          ))}
        </div>

        {filtered.length > 8 && (
          <div className="mt-9 text-center">
            <button type="button" onClick={() => setExpanded((v) => !v)} className="btn-ghost px-7">
              {expanded ? "Show Featured 8 Plates" : `View All ${filtered.length} Visual Studies`}
            </button>
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-forest-deep/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-forest shadow-2xl"
            >
              <div className="relative aspect-[16/9] bg-forest-deep">
                <img src={activePhoto.src} alt={activePhoto.title} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-forest-deep/80 text-paper-50 hover:bg-forest"
                  aria-label="Close lightbox"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i - 1 + filtered.length) % filtered.length)}
                  className="absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-forest-deep/80 text-paper-50 hover:bg-forest"
                  aria-label="Previous image"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i + 1) % filtered.length)}
                  className="absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-forest-deep/80 text-paper-50 hover:bg-forest"
                  aria-label="Next image"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="px-6 py-5">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
                  {activePhoto.category} · Plate {String(lightboxIdx + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}
                </div>
                <div className="mt-1 font-serif text-2xl text-paper-50">{activePhoto.title}</div>
                <p className="mt-1 text-sm text-paper-200/80">{activePhoto.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function CollectiveSection({ overview }) {
  return (
    <section id="collective" className="scroll-mt-20 border-b border-line bg-forest-deep py-24 text-paper-50 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.12fr_1fr] lg:items-center">
          <Reveal>
            <VideoShowcase
              src={SHOWCASE_VIDEOS.community.src}
              poster={SHOWCASE_VIDEOS.community.poster}
              eyebrow="Collective Reel"
              title={SHOWCASE_VIDEOS.community.title}
              caption={SHOWCASE_VIDEOS.community.caption}
              duration={SHOWCASE_VIDEOS.community.duration}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig-light" />
              <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-sig-light">
                Engineering Collective
              </span>
            </div>
            <h2 className="display text-[36px] text-paper-50 sm:text-[48px]">
              Clone tested blueprints &amp; field-proven playbooks.
            </h2>
            <p className="mt-4 text-[15.5px] leading-8 text-paper-200/80">
              Explore 180+ community mission templates for double-entry ledgers, SAML 2.0 SSO, and event streaming—or
              read post-mortems from teams running parallel coding agents in production.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/app/blueprints" className="btn-signal h-11 px-6">
                Browse Blueprints Library <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/app/community"
                className="btn h-11 border border-white/20 bg-white/5 px-6 text-paper-50 hover:border-sig-light hover:bg-white/10"
              >
                Read Engineering Posts
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Shared Blueprints Grid */}
        <div className="mt-16">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">1-Click Workspace Templates</div>
              <h3 className="title mt-1.5 text-[30px] text-paper-50">Featured Agent Blueprints</h3>
            </div>
            <Link to="/app/blueprints" className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-wider text-sig-light hover:text-paper-50">
              Full library <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {overview.featured_blueprints.map((bp) => (
              <Link
                key={bp.id}
                to="/app/blueprints"
                className="group overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/80 transition-all duration-300 hover:-translate-y-1 hover:border-sig-light/50"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={bp.cover}
                    alt={bp.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/15 to-transparent" />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-deep/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-sig-light backdrop-blur-md">
                    {bp.category}
                  </span>
                  <div className="absolute bottom-3 left-3.5 flex items-center gap-3 font-mono text-[11px] text-paper-200">
                    <span>{bp.waves} Waves</span>
                    <span>·</span>
                    <span>{bp.units_count} Units</span>
                  </div>
                </div>
                <div className="p-5">
                  <h4 className="font-serif text-[21px] leading-snug text-paper-50 group-hover:text-sig-light">
                    {bp.title}
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(bp.stack || []).slice(0, 3).map((s) => (
                      <span key={s} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10.5px] text-paper-200/80">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 font-mono text-[11px] text-paper-300/75">
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-sig-light" /> {bp.stars}</span>
                      <span className="flex items-center gap-1"><GitFork className="h-3.5 w-3.5" /> {bp.forks}</span>
                    </span>
                    <span className="text-sig-light">Clone →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Posts & Working Groups */}
        <div className="mt-16 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="title text-[28px] text-paper-50">Latest Engineering Dispatches</h3>
              <Link to="/app/community" className="font-mono text-[11px] uppercase tracking-wider text-sig-light hover:text-paper-50">
                All posts →
              </Link>
            </div>
            <div className="space-y-4">
              {overview.featured_posts.slice(0, 3).map((p) => (
                <Link
                  key={p.id}
                  to="/app/community"
                  className="group grid gap-4 overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/70 p-3.5 transition-all hover:border-sig-light/45 sm:grid-cols-[156px_1fr]"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl sm:aspect-auto sm:h-full">
                    <img src={p.cover} alt={p.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="flex flex-col justify-between py-1 pr-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light">{p.category}</span>
                      <h4 className="mt-1 font-serif text-[19.5px] leading-snug text-paper-50 group-hover:text-sig-light">{p.title}</h4>
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-6 text-paper-200/75">{p.summary}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[12px] text-paper-300/70">
                      <span>{p.author?.name} · {p.author?.role}</span>
                      <span className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-sig-light" /> {p.likes}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {p.comments?.length || 0}</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="title text-[28px] text-paper-50">Domain Working Groups</h3>
              <Link to="/app/guilds" className="font-mono text-[11px] uppercase tracking-wider text-sig-light hover:text-paper-50">
                Explore groups →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {overview.guilds.map((g) => (
                <Link
                  key={g.id}
                  to="/app/guilds"
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/80 p-4 transition-all hover:border-sig-light/50"
                >
                  <div className="mb-3 aspect-[16/9] overflow-hidden rounded-xl">
                    <img src={g.cover} alt={g.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="font-serif text-[18px] leading-snug text-paper-50 group-hover:text-sig-light">{g.name}</div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-paper-300/75">
                    <span className="flex items-center gap-1"><Users className="h-3 w-3 text-sig-light" /> {g.members.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> {g.blueprints}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function GovernanceSection() {
  return (
    <section id="governance" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-start">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Security, Privacy &amp; Governance</span>
            </div>
            <h2 className="display text-[36px] text-ink sm:text-[46px]">
              Built for predictable, auditable engineering.
            </h2>
            <p className="mt-3 text-[14.5px] leading-7 text-ink-3">
              Your source repositories stay on your machine, your model keys route directly without training retention,
              and full legal &amp; data-handling policies are documented transparently.
            </p>
            <div className="media-frame mt-7 aspect-[16/10] shadow-card">
              <img src="/images/archon-control-plane.jpg" alt="Archon control plane architecture" loading="lazy" />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/privacy" className="btn-ghost btn-sm">
                <BookOpenCheck className="h-3.5 w-3.5 text-sig-deep" /> Read Privacy Policy
              </Link>
              <Link to="/terms" className="btn-ghost btn-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-sig-deep" /> Terms &amp; Conditions
              </Link>
            </div>
          </Reveal>

          <div className="sheet overflow-hidden">
            <dl>
              {GOVERNANCE_SPECS.map(([title, body]) => (
                <div
                  key={title}
                  className="grid gap-2 border-b border-line px-6 py-5 last:border-b-0 sm:grid-cols-[210px_1fr] sm:gap-6 sm:px-8"
                >
                  <dt className="flex items-start gap-2 pt-0.5 text-[13.5px] font-semibold text-ink">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-go" />
                    {title}
                  </dt>
                  <dd className="text-[14.5px] leading-7 text-ink-2">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  const { user } = useAuth();
  const entry = user || DEMO_MODE ? "/app" : "/sign-in";
  return (
    <section className="relative overflow-hidden bg-forest-deep py-28 text-paper-50 md:py-36">
      <img
        src="/images/study-atrium-courtyard.jpg"
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/70 to-forest-deep/85" />
      <div className="relative z-10 mx-auto max-w-[1380px] px-5 text-center md:px-10">
        <Reveal>
          <div className="mx-auto mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-sig-light" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-sig-light">Ready Immediately</span>
            <span className="h-px w-8 bg-sig-light" />
          </div>
          <h2 className="display mx-auto max-w-4xl text-[42px] text-paper-50 sm:text-[60px] lg:text-[72px]">
            Ship parallel agent code with clear <span className="italic text-sig-light">specs</span> and real reviews.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-8 text-paper-200/85">
            Open the live Console with three pre-built sample missions ready to inspect, compile your own work graph in
            seconds, and connect OpenRouter and a Postgres database whenever you are ready for production scale.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3.5">
            <Link
              to={entry}
              className="btn h-12 bg-paper-50 px-8 text-[15px] font-semibold text-forest hover:bg-sig-tint"
            >
              Open Live Console <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/app/missions/new"
              className="btn h-12 border border-white/25 bg-white/10 px-8 text-[15px] text-paper-50 backdrop-blur-md hover:border-sig-light"
            >
              Create Your First Mission
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Landing() {
  const [overview, setOverview] = useState(FALLBACK_OVERVIEW);

  useEffect(() => {
    let active = true;
    api
      .get("/community/overview")
      .then((res) => {
        if (active && res.data?.metrics) setOverview(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav transparent />
      <main>
        <HeroScrollShowcase metrics={overview.metrics} />
        <FullScreenWalkthroughSection />
        <UseCasesSection />
        <StepByStepGuideSection />
        <InteractiveDemoSamplesSection />
        <CollectiveSection overview={overview} />
        <EditorialGallerySection />
        <GovernanceSection />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
