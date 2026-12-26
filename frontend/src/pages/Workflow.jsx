import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { Reveal } from "@/components/common/Motion";
import VideoShowcase from "@/components/common/VideoShowcase";

const STAGES = [
  {
    id: "vault",
    num: "01",
    short: "Context Vault",
    title: "Ground the spec in your Vault",
    summary: "Store ADRs, API error contracts, and runbooks once. Meridian pulls matching rules into every new spec and compiles a clean AGENTS.md.",
    bullets: [
      "BM25 retrieval cites exact team rules instead of guessing",
      "One-click AGENTS.md export for any repository or mission",
    ],
    image: "/images/meridian-vault-monolith.jpg",
    alt: "Stacked marble and ivory vault records bound with brass tabs",
    artifactLabel: "AGENTS.md excerpt",
    artifact: `# Repo Rules
- Store money as integer cents (ADR-04)
- Return 401 on missing auth, 403 on wrong tenant
- Escape CSV formulas (=, +, -, @)`,
  },
  {
    id: "plan",
    num: "02",
    short: "Parallel Waves",
    title: "Split the spec into parallel waves",
    summary: "Meridian decomposes your approved spec into an acyclic work graph. Units in the same wave touch separate files so agents never collide.",
    bullets: [
      "Explicit file globs and acceptance criteria per unit",
      "Automatic warning if two parallel units share a path",
    ],
    image: "/images/meridian-dag-sculpture.jpg",
    alt: "Ceramic work units linked by brass dependency tracks on dark slate",
    artifactLabel: "Wave 2 · Parallel Units",
    artifact: `U-04  Posting service        backend/ledger/posting.py
U-05  CSV & PDF exporter     backend/ledger/export.py
U-06  Invoice filter screen  frontend/src/pages/Invoices.jsx`,
  },
  {
    id: "run",
    num: "03",
    short: "Local Agents",
    title: "Hand briefs to your local agents",
    summary: "Copy a focused unit brief—or a full wave handoff—straight into Claude Code, Codex CLI, Cursor, Gemini CLI, or Aider on your own machine.",
    bullets: [
      "Zero repository cloning or remote execution risk",
      "Works with whichever coding CLI you already use",
    ],
    image: "/images/meridian-agent-dispatch.jpg",
    alt: "Developer desk showing code alongside a structured wave dependency graph",
    artifactLabel: "Unit Brief · U-05",
    artifact: `Scope:  backend/ledger/export.py, tests/test_export.py
Done:   - Filter rows by tenant_id + date range
        - Escape leading =, +, -, @ in CSV cells
Verify: pytest tests/test_export.py`,
  },
  {
    id: "review",
    num: "04",
    short: "Review Gate",
    title: "Verify every diff at the Review Gate",
    summary: "Paste the unified git diff. Meridian runs deterministic safety rules first, then checks every acceptance criterion and returns a clear verdict.",
    bullets: [
      "Flags leaked keys, raw SQL, swallowed errors, and missing tests",
      "Returns PASS, NEEDS CHANGES, or FAIL with exact line notes",
    ],
    image: "/images/meridian-review-gate.jpg",
    alt: "Emerald glass review arch scanning a ceramic work tile on brass rails",
    artifactLabel: "Review Verdict",
    artifact: `VERDICT: PASS
All 3 criteria verified across 2 files (+84 / -6).
- Secrets & SQL pre-scan: clean
- Tenant isolation check: verified in test_export.py`,
  },
];

export default function Workflow() {
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main>
        <section className="bg-sage arch-grid pb-16 pt-28 md:pb-24 md:pt-36">
          <div className="mx-auto max-w-[1380px] px-5 md:px-10">
            <span className="eyebrow">How Meridian works</span>
            <h1 className="display mt-4 max-w-[18ch] text-[42px] text-ink sm:text-[58px]">
              Four quiet stages from request to verified merge.
            </h1>
            <p className="mt-5 max-w-[38rem] text-[17px] leading-8 text-ink-2">
              Keep humans in charge of scope and review while agents execute clean, non-overlapping units in parallel.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              {STAGES.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper-50/85 px-4 py-2 text-[14px] font-medium text-ink transition-colors hover:border-ink/40 hover:bg-paper-50"
                >
                  <span className="font-mono text-[11.5px] text-sig-deep">{s.num}</span>
                  {s.short}
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-paper-50 py-16 md:py-24">
          <div className="mx-auto max-w-[1380px] space-y-20 px-5 md:space-y-28 md:px-10">
            {STAGES.map((stage, i) => (
              <Reveal key={stage.id}>
                <article
                  id={stage.id}
                  className="scroll-mt-24 grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16"
                >
                  <div className={i % 2 === 1 ? "lg:order-2" : undefined}>
                    <div className="img-frame aspect-[16/10] shadow-card">
                      <img src={stage.image} alt={stage.alt} loading="lazy" />
                    </div>
                  </div>
                  <div className={i % 2 === 1 ? "lg:order-1" : undefined}>
                    <span className="font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-sig-deep">
                      Stage {stage.num}
                    </span>
                    <h2 className="title mt-2 text-[32px] text-ink sm:text-[40px]">{stage.title}</h2>
                    <p className="mt-4 text-[16px] leading-7 text-ink-2">{stage.summary}</p>
                    <ul className="mt-5 space-y-2.5">
                      {stage.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-[15px] leading-6 text-ink">
                          <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-go-tint text-go">
                            <Check className="h-3 w-3" />
                          </span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 overflow-hidden rounded-xl border border-line bg-forest-deep text-paper-100 shadow-card">
                      <div className="border-b border-white/10 px-4 py-2 font-mono text-[11.5px] uppercase tracking-[0.12em] text-sig-light">
                        {stage.artifactLabel}
                      </div>
                      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-6 text-paper-100">
                        {stage.artifact}
                      </pre>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="bg-paper py-16 md:py-24">
          <div className="mx-auto max-w-[1120px] px-5 md:px-10">
            <Reveal>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="eyebrow">Architecture reel</span>
                  <h2 className="title mt-2 text-[32px] text-ink sm:text-[40px]">See the loop in twelve seconds.</h2>
                </div>
                <Link to="/blueprints" className="btn-ghost">
                  Browse starter blueprints <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <VideoShowcase
                src="/videos/architecture-reel.mp4"
                poster="/images/meridian-control-plane.jpg"
                title="Context Vault, Parallel Work Graph, and Review Gate"
                caption="Runs locally with your existing coding agent CLI"
              />
            </Reveal>
          </div>
        </section>

        <section className="bg-go arch-grid-dark text-white">
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-center md:px-10 md:py-20">
            <h2 className="display max-w-[16ch] text-[36px] sm:text-[48px]">Ready to plan your next feature?</h2>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/missions/new" className="btn h-12 bg-white px-7 text-[15px] font-semibold text-ink hover:bg-paper-100">
                Start a mission <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/security" className="btn h-12 border border-white/30 px-6 text-[15px] text-white hover:border-white/60 hover:bg-white/10">
                Security overview
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
