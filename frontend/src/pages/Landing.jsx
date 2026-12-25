import { Link } from "react-router-dom";
import Hero from "@/components/landing/Hero";
import Samples from "@/components/landing/Samples";
import Footer from "@/components/layout/Footer";
import MarketingNav from "@/components/layout/MarketingNav";

const QUESTIONS = [
  [
    "Does it run my agents?",
    "No. Meridian writes the brief for each unit. You paste it into Claude Code, Codex, Cursor, Gemini CLI or Aider on your own machine.",
  ],
  [
    "Can two agents still collide?",
    "Units in the same wave get separate files. If two of them share a path, one waits for the other or you see a warning before you hand it out.",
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
        <Samples />

        <section id="questions" className="scroll-mt-16 bg-paper-100 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
            <h2 className="display text-[36px] text-ink sm:text-[50px]">Before you start</h2>
            <dl className="grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
              {QUESTIONS.map(([q, a]) => (
                <div key={q}>
                  <dt className="text-[17px] font-semibold text-ink">{q}</dt>
                  <dd className="mt-2 text-[15.5px] leading-7 text-ink-2">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-go text-white">
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-center md:px-10 md:py-20">
            <h2 className="display max-w-[16ch] text-[36px] sm:text-[50px]">Bring one feature you need to ship.</h2>
            <Link to="/app/missions/new" className="btn h-12 bg-white px-7 text-[15px] font-semibold text-ink hover:bg-paper-100">
              Start a mission
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
