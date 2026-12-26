import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Hero from "@/components/landing/Hero";
import WorkflowShowcase from "@/components/landing/WorkflowShowcase";
import Samples from "@/components/landing/Samples";
import { Reveal } from "@/components/common/Motion";
import Footer from "@/components/layout/Footer";
import MarketingNav from "@/components/layout/MarketingNav";

const QUESTIONS = [
  [
    "Does it run my agents?",
    "No. Meridian writes the brief for each unit. You paste it into Claude Code, Codex, Cursor, Gemini CLI or Aider on your own machine.",
  ],
  [
    "Can two agents still collide?",
    "Units in the same wave get separate files. If two share a path, one waits for the other or Meridian flags the overlap first.",
  ],
  [
    "Does a pass mean it's safe to merge?",
    "It means the diff met the checks, with no obvious secrets or unsafe SQL. Treat it as a first pass and read the diff yourself.",
  ],
  [
    "Where does my data go?",
    "Prompts go to the AI provider set on the server, either Gemini or OpenRouter. Your missions are visible only to your account.",
  ],
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper-50">
      <MarketingNav />
      <main>
        <Hero />
        <WorkflowShowcase />
        <Samples />

        <section id="questions" className="scroll-mt-16 bg-paper-100 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)]">
            <Reveal>
              <span className="eyebrow">Direct answers</span>
              <h2 className="display mt-3 text-[36px] text-ink sm:text-[50px]">Before you start</h2>
              <p className="mt-4 max-w-xs text-[15.5px] leading-7 text-ink-2">
                Clear boundaries so you always know what stays local and what gets checked.
              </p>
              <Link to="/security" className="mt-5 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-ink underline underline-offset-4 hover:text-sig-deep">
                Read security &amp; privacy overview <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <dl className="grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
              {QUESTIONS.map(([q, a], idx) => (
                <Reveal key={q} delay={idx * 0.05}>
                  <dt className="text-[17px] font-semibold text-ink">{q}</dt>
                  <dd className="mt-2 text-[15.5px] leading-7 text-ink-2">{a}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        <section className="relative overflow-hidden bg-go arch-grid-dark text-white">
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-center md:px-10 md:py-20">
            <Reveal>
              <h2 className="display max-w-[16ch] text-[36px] sm:text-[50px]">Bring one feature you need to ship.</h2>
            </Reveal>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/missions/new" className="btn h-12 bg-white px-7 text-[15px] font-semibold text-ink hover:bg-paper-100">
                Start a mission <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how-it-works" className="btn h-12 border border-white/30 px-6 text-[15px] text-white hover:border-white/60 hover:bg-white/10">
                How it works
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
