import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/common/Motion";
import { MISSION_SAMPLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const AGENT_DOT = { "Claude Code": "bg-sig", "Codex CLI": "bg-forest", Cursor: "bg-[#3E6C8F]", Engineer: "bg-ink-4" };

const SAMPLE_COVERS = {
  "billing-export": { src: "/images/blueprint-ledger.jpg", alt: "Travertine slabs inlaid with brass representing ledger entries" },
  "enterprise-sso": { src: "/images/blueprint-security.jpg", alt: "Precision brass security lock mechanism on travertine" },
  "fastify-migration": { src: "/images/blueprint-distributed.jpg", alt: "Glass prisms refracting light in parallel routes" },
  "incident-timeline": { src: "/images/eng-server-racks.jpg", alt: "Clean engineering infrastructure racks behind architectural glass" },
};

const FEATURED_SAMPLES = MISSION_SAMPLES.slice(0, 4);

export default function Samples() {
  const reduced = useReducedMotion();
  const [id, setId] = useState(FEATURED_SAMPLES[0].id);
  const sample = FEATURED_SAMPLES.find((s) => s.id === id) || FEATURED_SAMPLES[0];
  const cover = SAMPLE_COVERS[sample.id] || SAMPLE_COVERS["billing-export"];

  return (
    <section id="samples" className="scroll-mt-16 bg-paper-50 py-20 md:py-28">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="eyebrow">Ready-to-run plans</span>
              <h2 className="display mt-3 max-w-[26ch] text-[36px] text-ink sm:text-[50px]">See what a plan looks like.</h2>
              <p className="mt-3 max-w-[36rem] text-[16.5px] leading-7 text-ink-2">
                Units in the same wave run side by side. Pick a sample, edit it, and start building.
              </p>
            </div>
            <Link to="/blueprints" className="btn-ghost shrink-0 self-start lg:self-auto">
              All blueprints <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
            {FEATURED_SAMPLES.map((s) => {
              const on = s.id === id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setId(s.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-left text-[14.5px] transition-colors lg:rounded-none lg:border-0 lg:border-l-2 lg:py-3.5 lg:pl-5 lg:text-[17px]",
                    on
                      ? "border-ink bg-paper-100 font-semibold text-ink lg:bg-transparent"
                      : "border-line-strong text-ink-3 hover:border-ink/40 hover:text-ink",
                  )}
                >
                  {s.short}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={sample.id}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0"
            >
              <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-line bg-paper p-5 sm:grid-cols-[200px_minmax(0,1fr)]">
                <div className="img-frame aspect-[16/10] sm:aspect-[4/3]">
                  <img src={cover.src} alt={cover.alt} loading="lazy" />
                </div>
                <div>
                  <p className="font-serif text-[21px] leading-[1.35] text-ink md:text-[25px]">{sample.intent}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {sample.stack.map((tech) => (
                      <span key={tech} className="chip bg-paper-50">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
                {sample.waves.map((units, i) => (
                  <div key={i}>
                    <h3 className="font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-ink-3">Wave {i + 1}</h3>
                    <ul className="mt-3 space-y-2.5">
                      {units.map(([title, agent]) => (
                        <li
                          key={title}
                          className="rounded-xl border border-transparent bg-sage-soft px-4 py-3 transition-all duration-200 hover:border-ink/15 hover:bg-sage/60"
                        >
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
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={`/app/missions/new?sample=${sample.id}`} className="btn-primary h-11 px-6 text-[14.5px]">
                  Use this sample <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/blueprints" className="btn-quiet h-11 text-[14.5px]">
                  Compare all blueprints
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
