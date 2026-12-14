import { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { Reveal } from "@/components/common/Motion";
import { CoreFallback } from "@/components/three/CoreFallback";
import { LiveBoard, SpecSheet, StripGraph, VaultIndex, VerdictSlip } from "@/components/landing/Illustrations";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const HeroScene = lazy(() => import("@/components/three/HeroScene"));

function SectionNo({ n, label, className }) {
  return (
    <div className={cn("label flex items-center gap-3 text-ink", className)}>
      <span className="bg-ink px-1.5 py-0.5 text-paper-50">{n}</span>
      {label}
    </div>
  );
}

function Hero() {
  const { user } = useAuth();
  const to = user ? "/app" : "/sign-in";
  return (
    <section className="relative overflow-hidden border-b border-ink">
      <div className="grid-major absolute inset-0" />
      <Suspense fallback={<CoreFallback />}>
        <HeroScene className="absolute inset-0" />
      </Suspense>

      <div className="pointer-events-none relative mx-auto flex min-h-[calc(100svh-90px)] max-w-[1360px] flex-col px-5 md:px-8">
        <div className="label flex flex-wrap gap-x-5 gap-y-1 pt-6 md:pt-9">
          <span className="text-ink">Fig. 01</span>
          <span>Mission M-0412 executing · 9 units · 3 waves</span>
        </div>

        <h1 className="display mt-5 text-[54px] text-ink sm:text-[88px] lg:text-[104px] xl:text-[118px]">
          Agents write
          <br />
          the code.
          <br />
          <span className="relative inline-block">
            Archon decides
            <br />
            when it&apos;s <span className="relative">done<span className="absolute -bottom-[0.04em] left-0 h-[0.08em] w-full bg-sig" /></span>.
          </span>
        </h1>

        <div className="pointer-events-auto mt-7 max-w-[460px] md:mt-8">
          <p className="text-[16px] leading-7 text-ink-2 md:text-[17px]">
            Turn one sentence of intent into a spec with acceptance checks, split it into units that Claude Code, Codex
            or Cursor can run in parallel without colliding, and hold every diff until it proves the checks pass.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Link to={to} className="btn-primary h-12 px-5 text-[15px]">
              <span className="h-2.5 w-2.5 bg-sig" /> Open the console
            </Link>
            <a href="#method" className="btn-ghost h-12 bg-paper/70 px-5 text-[15px]">
              Read the method <ArrowDown className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="min-h-[52vh] flex-1 md:min-h-[80px]" />
        <div className="absolute bottom-4 right-5 hidden border border-ink bg-paper-50/90 font-mono text-[10.5px] uppercase tracking-wider text-ink-2 md:right-8 md:block">
          <div className="border-b border-ink bg-ink px-2 py-0.5 text-paper-100">Legend</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-2 py-1.5">
            {[["bg-[#B9B5AA]", "Queued"], ["bg-sig", "Running"], ["bg-caution", "In review"], ["bg-go", "Merged"]].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className={cn("h-2.5 w-2.5", c)} />
                {l}
              </span>
            ))}
            <span className="col-span-2 flex items-center gap-1.5">
              <span className="h-[2px] w-5 bg-sig" /> Critical path
            </span>
          </div>
        </div>
      </div>

      <div className="relative border-t border-ink bg-paper-50">
        <dl className="mx-auto grid max-w-[1360px] grid-cols-2 md:grid-cols-4">
          {[
            ["Input", "One sentence of intent"],
            ["Output", "Spec · 5 to 12 units · verdict"],
            ["Works with", "Any agent that reads markdown"],
            ["Runs on your machine", "Nothing. It plans and checks."],
          ].map(([k, v], i) => (
            <div key={k} className={cn("border-line px-5 py-4 md:px-8", i % 2 === 0 && "border-r", i < 2 && "border-b md:border-b-0", i === 1 && "md:border-r", i === 2 && "md:border-r")}>
              <dt className="label">{k}</dt>
              <dd className="mt-1 text-[14px] font-semibold text-ink md:text-[15px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const LOG = [
  ["09:14", "codex", "Rewrote src/api/types.ts while cursor was building screens against the old shape.", "Work graph", "files in scope per unit"],
  ["09:31", "claude-code", "Marked the export task done. The CSV had no header row and PDF was never built.", "Spec", "acceptance checks"],
  ["10:02", "cursor", "Invented a new error format. The team returns {error, message} everywhere else.", "Vault", "AGENTS.md"],
  ["10:20", "codex", "Shipped a hard-coded Stripe key in a diff whose tests passed.", "Review gate", "verdict FAIL"],
  ["10:47", "human", "Spent 40 minutes reading three agent PRs to find the one that broke auth.", "Board", "one unit, one owner"],
];

function FailureLog() {
  return (
    <section id="log" className="scroll-mt-24 border-b border-ink">
      <div className="mx-auto grid max-w-[1360px] lg:grid-cols-[380px_1fr]">
        <div className="border-b border-line px-5 py-10 md:px-8 lg:border-b-0 lg:border-r">
          <SectionNo n="01" label="Failure log" />
          <h2 className="title mt-6 text-[44px] text-ink md:text-[56px]">Five agents, no plan, one Tuesday morning.</h2>
          <p className="mt-5 text-[15px] leading-7 text-ink-2">
            Coding agents are good at a well-scoped task. What breaks is everything around the task: who owns which
            files, what done means, which conventions apply, and whether the diff is safe. That costs more review time
            than the generated code saved.
          </p>
          <p className="label mt-8">Illustrative log · common failure modes</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse font-mono text-[12.5px]">
            <thead>
              <tr className="border-b border-ink text-left">
                {["Time", "Agent", "What happened", "Caught by"].map((h) => (
                  <th key={h} className="label px-5 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LOG.map(([time, agent, what, step, how], i) => (
                <Reveal as="tr" key={time} delay={i * 0.06} className="border-b border-line align-top last:border-b-0 hover:bg-paper-50">
                  <td className="num px-5 py-4 text-ink-3">{time}</td>
                  <td className="px-5 py-4 text-ink">{agent}</td>
                  <td className="px-5 py-4 font-sans text-[14.5px] leading-6 text-ink">{what}</td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="flex items-center gap-2 font-semibold text-ink">
                      <span className="h-2 w-2 bg-sig" />
                      {step}
                    </span>
                    <span className="mt-0.5 block pl-4 text-[11px] text-ink-3">{how}</span>
                  </td>
                </Reveal>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    name: "Spec",
    body: "Intent becomes a spec with an objective, non-goals, interfaces, risks and acceptance checks a machine can verify. Grounded on your vault, streamed, editable.",
    art: <SpecSheet />,
  },
  {
    n: "02",
    name: "Graph",
    body: "The spec splits into 5 to 12 units with files in scope, verify commands and an agent each. Units are grouped into waves that can run in parallel. Cycles are rejected.",
    art: <StripGraph />,
  },
  {
    n: "03",
    name: "Gate",
    body: "Paste the diff an agent produced. The gate checks it against the unit's criteria and looks for secrets, injection, debug output and missing tests. FAIL holds the merge.",
    art: <VerdictSlip />,
  },
];

function Method() {
  return (
    <section id="method" className="scroll-mt-24 border-b border-ink">
      <div className="mx-auto max-w-[1360px]">
        <div className="flex flex-col justify-between gap-6 border-b border-line px-5 py-10 md:flex-row md:items-end md:px-8">
          <div>
            <SectionNo n="02" label="Method" />
            <h2 className="title mt-6 max-w-3xl text-[44px] text-ink md:text-[64px]">Three documents, produced in order, each one checkable.</h2>
          </div>
          <p className="max-w-sm text-[15px] leading-7 text-ink-2">
            Archon never runs your agents. It writes what they should do, routes the work, and reads what comes back.
          </p>
        </div>
        <div className="grid md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08} className={cn("flex flex-col border-line px-5 py-8 md:px-8", i < 2 && "border-b md:border-b-0 md:border-r")}>
              <div className="flex items-baseline justify-between">
                <span className="display text-[88px] text-ink">{s.n}</span>
                <span className="label text-ink">{s.name}</span>
              </div>
              <p className="mt-3 min-h-[120px] text-[15px] leading-7 text-ink-2">{s.body}</p>
              <div className="mt-5">{s.art}</div>
            </Reveal>
          ))}
        </div>
        <div className="grid border-t border-line md:grid-cols-[1fr_1.3fr]">
          <div className="border-b border-line px-5 py-8 md:border-b-0 md:border-r md:px-8">
            <div className="flex items-baseline gap-4">
              <span className="display text-[56px] text-ink-4">+</span>
              <span className="label text-ink">Context vault</span>
            </div>
            <p className="mt-3 max-w-md text-[15px] leading-7 text-ink-2">
              Decisions, conventions, API contracts and runbooks live in one place. Specs and answers cite them, and the
              vault compiles an AGENTS.md so every agent starts from the same rules.
            </p>
          </div>
          <div className="px-5 py-8 md:px-8">
            <VaultIndex />
          </div>
        </div>
      </div>
    </section>
  );
}

function Board() {
  return (
    <section id="board" className="scroll-mt-24 border-b border-ink bg-paper-100">
      <div className="mx-auto max-w-[1360px] px-5 py-12 md:px-8">
        <div className="mb-8 grid gap-6 md:grid-cols-[1fr_380px] md:items-end">
          <div>
            <SectionNo n="03" label="Board" />
            <h2 className="title mt-6 text-[44px] text-ink md:text-[64px]">Every unit is a strip. Every strip has one owner.</h2>
          </div>
          <p className="text-[15px] leading-7 text-ink-2">
            Borrowed from air traffic control, where each flight is a paper strip that moves between bays. A unit cannot
            leave Queued until the units it depends on have merged.
          </p>
        </div>
        <LiveBoard />
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-ink-3">
          <span>CC Claude Code</span>
          <span>CX Codex</span>
          <span>CU Cursor</span>
          <span>HU Human</span>
        </div>
      </div>
    </section>
  );
}

const SPEC_ROWS = [
  ["Runs your agents", "No. It writes the brief and checks the result. Your agents run where they already run."],
  ["Needs repository access", "No. You paste diffs today. A GitHub App that pulls PR diffs and posts verdicts as checks is the next step."],
  ["Agents supported", "Anything that reads markdown: Claude Code, Codex CLI, Cursor, Copilot agent, Gemini CLI, Aider, your own scripts."],
  ["Model", "Any OpenRouter model, with fallbacks when the primary errors or is rate limited."],
  ["Storage", "Your Supabase project. Tenant isolation is enforced on every query."],
  ["Cost", "Your model tokens. Every unit carries a token estimate so the budget is visible before work starts."],
  ["Limits", "The gate reads what you paste and does not execute verify commands. Retrieval is keyword ranked, not embeddings."],
];

function SpecTable() {
  return (
    <section id="spec" className="scroll-mt-24 border-b border-ink">
      <div className="mx-auto grid max-w-[1360px] lg:grid-cols-[380px_1fr]">
        <div className="border-b border-line px-5 py-10 md:px-8 lg:border-b-0 lg:border-r">
          <SectionNo n="04" label="Spec sheet" />
          <h2 className="title mt-6 text-[44px] text-ink md:text-[56px]">What it does, and what it does not.</h2>
        </div>
        <dl>
          {SPEC_ROWS.map(([k, v]) => (
            <div key={k} className="grid gap-1 border-b border-line px-5 py-4 last:border-b-0 md:grid-cols-[240px_1fr] md:gap-6 md:px-8">
              <dt className="label pt-1 text-ink">{k}</dt>
              <dd className="text-[15px] leading-7 text-ink-2">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function FinalCta() {
  const { user } = useAuth();
  return (
    <section className="bg-ink text-paper-50">
      <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:px-8 md:py-20">
        <h2 className="display text-[64px] md:text-[120px]">
          Give your
          <br />
          agents a <span className="text-sig">plan</span>.
        </h2>
        <div className="max-w-sm">
          <p className="text-[15px] leading-7 text-paper-300">
            The console runs without accounts in local development: in-memory storage and a mock model, so you can see the
            whole loop before wiring keys.
          </p>
          <Link to={user ? "/app" : "/sign-in"} className="btn mt-6 h-12 bg-sig px-5 text-[15px] text-white hover:bg-sig-deep">
            Open the console <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main>
        <Hero />
        <FailureLog />
        <Method />
        <Board />
        <SpecTable />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
