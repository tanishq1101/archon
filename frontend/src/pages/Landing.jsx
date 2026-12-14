import { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BookOpenCheck,
  Boxes,
  ChevronDown,
  Coins,
  GitBranch,
  GitPullRequestArrow,
  Network,
  Plus,
  Route,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { Reveal, TiltCard } from "@/components/common/Motion";
import { CoreFallback } from "@/components/three/CoreFallback";
import { BudgetMeter, MiniGraph, SpecSnippet, TelemetryCard, VaultTree, VerdictCard } from "@/components/landing/Illustrations";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

const AGENT_TARGETS = ["Claude Code", "Codex CLI", "Cursor agents", "GitHub Copilot agent", "Gemini CLI", "Aider", "Any shell agent", "Your own scripts"];

const PROBLEMS = [
  {
    n: "01",
    title: "Ambiguity compounds",
    body: "An agent fills every gap in a vague ticket with a guess. Ten agents make ten different guesses, and each one looks plausible in review.",
  },
  {
    n: "02",
    title: "Parallel agents collide",
    body: "Without an explicit dependency graph, two sessions edit the same files, invent two versions of one interface, and leave you a merge to untangle.",
  },
  {
    n: "03",
    title: "Nobody checks the work",
    body: "Agents report success because the code compiles. Whether it meets the acceptance criteria is a different question, and it rarely gets asked.",
  },
];

const LOOP = [
  { icon: Sparkles, step: "Intent", title: "Say what you want", body: "Plain language, your stack, your constraints. Archon pulls relevant decisions from your vault before it writes anything." },
  { icon: ScrollText, step: "Spec", title: "Compile a mission spec", body: "Objective, non-goals, constraints, architecture sketch and testable acceptance criteria. Editable, versioned with the mission." },
  { icon: Network, step: "Graph", title: "Plan the work graph", body: "Agent-sized units with files, verify commands and dependencies. Waves are recomputed from the graph, never trusted from the model." },
  { icon: ShieldCheck, step: "Gate", title: "Review before merge", body: "Paste the diff. The gate checks each criterion against evidence and flags secrets, injection and missing tests." },
];

const PRINCIPLES = [
  ["Spec-first", "The spec is the contract between you and every agent. Change it, and the plan follows."],
  ["Parallel by default", "Dependencies are explicit, so everything without one runs at the same time."],
  ["Verified, not assumed", "A unit is done when its verify commands pass and the gate says PASS, not when an agent says so."],
  ["Bring your model", "Route through OpenRouter to the model you trust. Archon stores prompts, not lock-in."],
  ["Plain-text handoff", "Missions export as Markdown and AGENTS.md that any agent, CLI or human can read."],
  ["Humans where it counts", "Credentials, payments and product calls are routed to a person, by design."],
];

const FAQ = [
  ["Does Archon run the agents?", "No. Archon plans, routes and verifies. Your agents (Claude Code, Codex, Cursor or a script) do the coding in your repo. Each unit exports a brief, file scope and verify commands they can execute directly, and the mission exports as one Markdown handoff."],
  ["Which models does it use?", "Any model on OpenRouter, set with AI_MODEL and AI_FALLBACK_MODELS. Without a key, Archon runs in an offline mode with deterministic planning and a rule-based review gate so you can try the whole workflow."],
  ["How is the work graph kept sane?", "The model proposes dependencies; the server drops unknown and self references, breaks cycles, rejects edits that would create one, and recomputes execution waves and the critical path from the graph itself."],
  ["What does the review gate actually check?", "Every acceptance criterion against evidence in the diff, then correctness, security (secrets, injection, authz, TLS), data-loss risk, missing tests and scope creep. PASS requires every criterion met and no high or critical findings."],
  ["Where does my data live?", "In your own Supabase Postgres. Every query is scoped to the signed-in user, and the migrations enable row-level security so only the backend's service role can read the tables."],
];

function Hero() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, 120]);
  const opacity = useTransform(scrollY, [0, 500], [1, 0]);

  return (
    <section className="noise relative min-h-[100svh] overflow-hidden">
      <Suspense fallback={<CoreFallback />}>
        <HeroScene className="absolute inset-0" />
      </Suspense>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_40%,rgba(5,6,10,.85),transparent_60%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[30%] bg-gradient-to-b from-transparent via-ink-950/60 to-ink-950/80 md:hidden" />

      <motion.div style={{ y, opacity }} className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 pb-24 pt-32">
        <motion.a
          href="#product"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="chip mb-7 w-fit border-ember/30 bg-ember/[0.07] py-1.5 pr-3 text-ember-soft backdrop-blur-md hover:bg-ember/[0.12]"
        >
          <span className="rounded-full bg-ember px-1.5 py-px text-[10px] font-semibold text-ink-950">NEW</span>
          Review gate for agent pull requests
          <ArrowRight className="h-3 w-3" />
        </motion.a>

        <h1 className="max-w-3xl text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] text-fog sm:text-6xl md:text-[78px]">
          {["Mission", "control", "for", "your"].map((w, i) => (
            <motion.span
              key={w}
              className="mr-[0.22em] inline-block"
              initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {w}
            </motion.span>
          ))}
          <motion.span
            className="text-gradient inline-block pr-2 font-display font-normal italic tracking-[-0.01em]"
            initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.9, delay: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
          >
            AI coding agents.
          </motion.span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.65 }}
          className="mt-7 max-w-xl text-[17px] leading-8 text-fog-2"
        >
          Archon compiles your intent into a spec agents can't misread, splits it into a dependency graph they can run in parallel, and blocks every
          merge that misses its acceptance criteria.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-9 flex flex-wrap items-center gap-3"
        >
          <Link to={user ? "/app/missions/new" : "/sign-in"} className="btn-primary px-5 py-3 text-[15px]">
            Launch a mission <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#loop" className="btn-ghost px-5 py-3 text-[15px] backdrop-blur-md">
            See the loop
          </a>
          <span className="ml-1 hidden items-center gap-2 text-xs text-fog-4 sm:flex">
            <span className="kbd">spec</span>→<span className="kbd">graph</span>→<span className="kbd">gate</span>
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1 }} className="mt-14 hidden md:block">
          <TelemetryCard />
        </motion.div>
      </motion.div>

      <motion.a
        href="#agents"
        style={{ opacity }}
        className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] text-fog-4"
        aria-label="Scroll down"
      >
        <span className="label">Scroll</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </motion.a>
    </section>
  );
}

function AgentMarquee() {
  return (
    <section id="agents" className="border-y border-white/[0.05] bg-ink-900/40 py-6">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6">
        <span className="label hidden shrink-0 sm:block">Hands off to</span>
        <div className="mask-fade-x relative flex-1 overflow-hidden">
          <div className="flex w-max animate-marquee gap-10">
            {[...AGENT_TARGETS, ...AGENT_TARGETS].map((name, i) => (
              <span key={i} className="flex items-center gap-2 whitespace-nowrap text-[15px] text-fog-3">
                <Boxes className="h-4 w-4 text-fog-4" /> {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Problem() {
  return (
    <section className="relative px-6 py-28 md:py-36">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="label mb-5">The new bottleneck</p>
          <h2 className="max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-fog md:text-6xl">
            Agents got fast. <span className="font-display font-normal italic text-fog-3">Specs, plans and reviews didn't.</span>
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] md:grid-cols-3">
          {PROBLEMS.map((p, i) => (
            <Reveal key={p.n} delay={i * 0.1} className="bg-ink-950 p-8">
              <div className="font-mono text-xs text-ember">{p.n}</div>
              <h3 className="mt-6 text-xl font-semibold text-fog">{p.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-fog-3">{p.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Loop() {
  return (
    <section id="loop" className="relative scroll-mt-24 overflow-hidden px-6 py-28">
      <div className="bg-grid mask-fade-b absolute inset-0 opacity-50" />
      <div className="relative mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="label mb-4">The loop</p>
          <h2 className="text-4xl font-semibold tracking-[-0.03em] text-fog md:text-5xl">
            Four steps from intent to <span className="font-display font-normal italic text-gradient">merged</span>.
          </h2>
        </Reveal>
        <div className="relative mt-20 grid gap-6 md:grid-cols-4">
          <svg className="pointer-events-none absolute left-0 right-0 top-[38px] hidden h-2 w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 2">
            <line x1="12" x2="88" y1="1" y2="1" stroke="rgba(255,143,102,.45)" strokeWidth=".25" strokeDasharray="1 1" className="animate-dash-flow" />
          </svg>
          {LOOP.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.12} className="relative">
              <div className="relative z-10 mx-auto mb-6 grid h-[76px] w-[76px] place-items-center rounded-2xl border border-white/10 bg-ink-850 shadow-panel">
                <span className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.06] to-transparent" />
                <s.icon className="h-7 w-7 text-ember-soft" />
                <span className="absolute -right-2 -top-2 rounded-full border border-white/10 bg-ink-900 px-1.5 font-mono text-[10px] text-fog-3">{i + 1}</span>
              </div>
              <div className="text-center">
                <div className="label">{s.step}</div>
                <h3 className="mt-2 text-lg font-semibold text-fog">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-fog-3">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Bento() {
  const cards = [
    {
      icon: ScrollText,
      title: "Spec compiler",
      body: "Turns a paragraph of intent into a spec with non-goals and acceptance criteria an agent can test against.",
      visual: <SpecSnippet />,
      span: "md:col-span-3",
    },
    {
      icon: GitBranch,
      title: "Work graph",
      body: "Agent-sized units, explicit dependencies, execution waves and the critical path. Everything in one wave runs in parallel.",
      visual: <MiniGraph />,
      span: "md:col-span-3",
    },
    { icon: BookOpenCheck, title: "Context vault", body: "ADRs, conventions and runbooks compiled into an AGENTS.md every agent reads first.", visual: <VaultTree />, span: "md:col-span-2" },
    { icon: GitPullRequestArrow, title: "Review gate", body: "Criteria-by-criteria verdicts with evidence. PASS is earned, not assumed.", visual: <VerdictCard />, span: "md:col-span-2" },
    { icon: Coins, title: "Token budget", body: "Estimated versus merged spend per mission, so a runaway plan shows up before the invoice does.", visual: <BudgetMeter />, span: "md:col-span-2" },
  ];
  return (
    <section id="product" className="scroll-mt-24 px-6 py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="label mb-4">Product</p>
            <h2 className="max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-fog md:text-5xl">
              One console for the work <span className="font-display font-normal italic text-fog-3">around</span> the code.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-7 text-fog-3">
            Your agents already write code. Archon owns what they are missing: a precise brief, a safe order of work, shared context and a second
            opinion.
          </p>
        </Reveal>
        <div className="mt-14 grid gap-4 md:grid-cols-6">
          {cards.map((c, i) => (
            <Reveal key={c.title} delay={(i % 3) * 0.08} className={c.span}>
              <TiltCard max={5} className="panel panel-hover flex flex-col overflow-hidden p-6">
                <div className="flex items-center gap-2.5" style={{ transform: "translateZ(30px)" }}>
                  <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
                    <c.icon className="h-4 w-4 text-ember-soft" />
                  </span>
                  <h3 className="font-semibold text-fog">{c.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-fog-3">{c.body}</p>
                <div className="mt-6 flex-1" style={{ transform: "translateZ(20px)" }}>
                  {c.visual}
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Principles() {
  return (
    <section id="principles" className="scroll-mt-24 border-y border-white/[0.05] bg-ink-900/30 px-6 py-28">
      <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-[1fr_1.6fr]">
        <Reveal>
          <p className="label mb-4">Principles</p>
          <h2 className="text-4xl font-semibold tracking-[-0.03em] text-fog">How Archon is opinionated.</h2>
          <p className="mt-4 text-[15px] leading-7 text-fog-3">Six rules the product enforces so a fleet of agents behaves like one careful engineer.</p>
          <div className="mt-8 flex gap-3">
            <Route className="h-5 w-5 text-ember-soft" />
            <Workflow className="h-5 w-5 text-ion" />
          </div>
        </Reveal>
        <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {PRINCIPLES.map(([title, body], i) => (
            <Reveal key={title} delay={(i % 2) * 0.08}>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] text-fog-4">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-semibold text-fog">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-fog-3">{body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="scroll-mt-24 px-6 py-28">
      <div className="mx-auto max-w-3xl">
        <Reveal className="text-center">
          <p className="label mb-4">FAQ</p>
          <h2 className="text-4xl font-semibold tracking-[-0.03em] text-fog">Questions teams ask first</h2>
        </Reveal>
        <div className="mt-12 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07]">
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left"
                onClick={() => setOpen(open === i ? -1 : i)}
                aria-expanded={open === i}
              >
                <span className="font-medium text-fog">{q}</span>
                <Plus className={cn("h-4 w-4 shrink-0 text-fog-3 transition-transform duration-300", open === i && "rotate-45 text-ember-soft")} />
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="px-6 pb-6 text-[15px] leading-7 text-fog-3">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  const { user } = useAuth();
  return (
    <section className="px-6 pb-28">
      <Reveal className="noise relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-900 px-8 py-20 text-center">
        <div className="absolute left-1/2 top-0 h-[340px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember/25 blur-[110px]" />
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-60" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-fog md:text-5xl">
            Give your agents a plan <span className="font-display font-normal italic text-gradient">worth following.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-7 text-fog-3">Start with one mission. Spec, graph and gate in under ten minutes.</p>
          <Link to={user ? "/app/missions/new" : "/sign-in"} className="btn-primary mt-9 px-6 py-3 text-[15px]">
            Launch your first mission <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="relative">
      <MarketingNav />
      <main>
        <Hero />
        <AgentMarquee />
        <Problem />
        <Loop />
        <Bento />
        <Principles />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
