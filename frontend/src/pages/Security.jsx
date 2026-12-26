import { Link } from "react-router-dom";
import { ArrowRight, Lock, ShieldCheck, Terminal } from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { Reveal } from "@/components/common/Motion";

const BOUNDARIES = [
  {
    icon: Terminal,
    title: "Code stays on your machine",
    text: "Meridian never clones your private repository or executes shell commands. Your local CLI agents run inside your own workspace.",
  },
  {
    icon: ShieldCheck,
    title: "Deterministic diff pre-scan",
    text: "Every submitted diff is checked locally for leaked API keys, raw SQL string concatenation, swallowed errors, and out-of-scope edits.",
  },
  {
    icon: Lock,
    title: "Strict tenant isolation",
    text: "Cloud persistence uses Supabase PostgreSQL with Row-Level Security scoped to your authenticated user ID, or local SQLite in dev mode.",
  },
];

const CHECKS = [
  ["Credential hygiene", "Detects hardcoded tokens, PEM blocks, and live keys before review."],
  ["Unsafe SQL patterns", "Flags raw string interpolation in queries instead of parameterized SQL."],
  ["Scope boundaries", "Warns when an agent modifies files outside the unit's assigned paths."],
  ["Test coverage", "Checks that new behavior ships with matching automated verification."],
];

export default function Security() {
  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main>
        <section className="bg-forest-deep arch-grid-dark pb-16 pt-28 text-paper-50 md:pb-24 md:pt-36">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div>
              <span className="eyebrow-dark">Security &amp; trust</span>
              <h1 className="display mt-4 max-w-[15ch] text-[42px] sm:text-[58px]">
                Clear boundaries for AI-assisted shipping.
              </h1>
              <p className="mt-5 max-w-[36rem] text-[17px] leading-8 text-paper-200/85">
                Meridian is a planning and diff-review control plane—not a remote code runner. Here is exactly what stays local and what gets verified.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/privacy" className="btn h-11 bg-paper-50 px-6 text-[14.5px] font-semibold text-ink hover:bg-paper-100">
                  Privacy policy
                </Link>
                <Link to="/terms" className="btn h-11 border border-white/25 px-6 text-[14.5px] text-paper-100 hover:border-white/50 hover:bg-white/5">
                  Terms &amp; conditions
                </Link>
              </div>
            </div>
            <div className="img-frame aspect-[16/10] border-white/15 bg-forest-mid shadow-panel">
              <img
                src="/images/compute-sanctuary.jpg"
                alt="Architectural glass server room representing isolated infrastructure"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="bg-paper-50 py-16 md:py-24">
          <div className="mx-auto max-w-[1380px] px-5 md:px-10">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {BOUNDARIES.map((item, idx) => (
                <Reveal key={item.title} delay={idx * 0.06}>
                  <div className="card-editorial flex h-full flex-col p-7">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-sage text-forest">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <h2 className="title mt-5 text-[24px] text-ink">{item.title}</h2>
                    <p className="mt-2.5 text-[15px] leading-7 text-ink-2">{item.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-paper py-16 md:py-24">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-2">
            <Reveal>
              <div className="img-frame aspect-[16/10] shadow-card">
                <img
                  src="/images/eng-whiteboard-review.jpg"
                  alt="Architecture review room with clear system diagram on glass whiteboard"
                  loading="lazy"
                />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <span className="eyebrow">Review Gate checks</span>
              <h2 className="title mt-3 text-[34px] text-ink sm:text-[42px]">
                Automated first pass, human final call.
              </h2>
              <p className="mt-3 text-[15.5px] leading-7 text-ink-2">
                A passing verdict confirms every criterion and deterministic check was met. Engineers always stay in control of final merges.
              </p>
              <dl className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {CHECKS.map(([name, desc]) => (
                  <div key={name} className="rounded-xl border border-line bg-paper-50 p-4">
                    <dt className="text-[15px] font-semibold text-ink">{name}</dt>
                    <dd className="mt-1 text-[14px] leading-6 text-ink-2">{desc}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8">
                <Link to="/app/missions/new" className="btn-primary h-11 px-6">
                  Start a mission <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
