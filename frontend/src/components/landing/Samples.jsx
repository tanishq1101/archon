import { useState } from "react";
import { Link } from "react-router-dom";
import { MISSION_SAMPLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const AGENT_DOT = { "Claude Code": "bg-sig", "Codex CLI": "bg-forest", Cursor: "bg-[#3E6C8F]", Engineer: "bg-ink-4" };

export default function Samples() {
  const [id, setId] = useState(MISSION_SAMPLES[0].id);
  const sample = MISSION_SAMPLES.find((s) => s.id === id);

  return (
    <section id="samples" className="scroll-mt-16 bg-paper-50 py-20 md:py-28">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <h2 className="display max-w-[26ch] text-[36px] text-ink sm:text-[50px]">See what a plan looks like.</h2>
        <p className="mt-4 max-w-[36rem] text-[16.5px] leading-7 text-ink-2">
          Units in the same wave run at the same time. Pick a sample, then edit it and make it yours.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-0 lg:px-0">
            {MISSION_SAMPLES.map((s) => {
              const on = s.id === id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setId(s.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-left text-[14.5px] transition-colors lg:rounded-none lg:border-0 lg:border-l-2 lg:py-3 lg:pl-5 lg:text-[17px]",
                    on
                      ? "border-ink bg-paper-100 font-semibold text-ink lg:bg-transparent"
                      : "border-line-strong text-ink-3 hover:text-ink",
                  )}
                >
                  {s.short}
                </button>
              );
            })}
          </div>

          <div className="min-w-0">
            <p className="max-w-[44rem] font-serif text-[22px] leading-[1.4] text-ink md:text-[26px]">{sample.intent}</p>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {sample.waves.map((units, i) => (
                <div key={i}>
                  <h3 className="text-[14px] font-semibold text-ink-3">Wave {i + 1}</h3>
                  <ul className="mt-3 space-y-2.5">
                    {units.map(([title, agent]) => (
                      <li key={title} className="rounded-lg bg-[#EDF2EE] px-4 py-3">
                        <div className="text-[15px] font-medium leading-snug text-ink">{title}</div>
                        <div className="mt-1.5 flex items-center gap-2 text-[13px] text-ink-3">
                          <span className={cn("h-2 w-2 rounded-full", AGENT_DOT[agent])} />
                          {agent}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link to={`/app/missions/new?sample=${sample.id}`} className="btn-primary mt-8 h-11 px-6 text-[14.5px]">
              Use this sample
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
