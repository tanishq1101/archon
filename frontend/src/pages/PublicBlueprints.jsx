import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import { Reveal, TiltCard } from "@/components/common/Motion";
import WaveGlyph from "@/components/common/WaveGlyph";
import { MISSION_SAMPLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function PublicBlueprints() {
  const [category, setCategory] = useState("All");
  const categories = useMemo(
    () => ["All", ...new Set(MISSION_SAMPLES.map((m) => m.category))],
    [],
  );

  const visible = useMemo(
    () => (category === "All" ? MISSION_SAMPLES : MISSION_SAMPLES.filter((m) => m.category === category)),
    [category],
  );

  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav />
      <main>
        <section className="bg-sage arch-grid pb-14 pt-28 md:pb-20 md:pt-36">
          <div className="mx-auto max-w-[1380px] px-5 md:px-10">
            <span className="eyebrow">Starter blueprints</span>
            <h1 className="display mt-4 max-w-[18ch] text-[42px] text-ink sm:text-[58px]">
              Proven specs you can fork in one click.
            </h1>
            <p className="mt-4 max-w-[38rem] text-[17px] leading-8 text-ink-2">
              Every blueprint includes a crisp goal, strict constraints, and a non-overlapping wave layout. Pick one and customize it for your stack.
            </p>
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter blueprints by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-[14px] font-medium transition-colors",
                    category === cat
                      ? "border-forest bg-forest text-white"
                      : "border-ink/15 bg-paper-50/80 text-ink-2 hover:border-ink/40 hover:text-ink",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-paper-50 py-16 md:py-24">
          <div className="mx-auto max-w-[1380px] px-5 md:px-10">
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((bp, i) => {
                const unitCount = bp.waves.reduce((sum, w) => sum + w.length, 0);
                return (
                  <Reveal key={bp.id} delay={i * 0.05}>
                    <TiltCard className="h-full">
                      <article className="group card-editorial flex h-full flex-col overflow-hidden">
                        <div className="relative aspect-[16/10] overflow-hidden bg-sage">
                          <img
                            src={bp.cover}
                            alt={bp.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-forest-deep/15 to-transparent" />
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3">
                            <span className="rounded-full bg-paper-50/90 px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink backdrop-blur">
                              {bp.category}
                            </span>
                            <WaveGlyph waves={bp.waves.length} units={unitCount} className="scale-75 origin-bottom-right" />
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col p-6">
                          <h2 className="title text-[24px] leading-snug text-ink">{bp.title}</h2>
                          <p className="mt-2.5 text-[14.5px] leading-6 text-ink-2">{bp.intent}</p>

                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {bp.stack.map((tech) => (
                              <span key={tech} className="chip">
                                {tech}
                              </span>
                            ))}
                          </div>

                          <div className="mt-5 border-t border-line pt-4">
                            <p className="font-mono text-[11.5px] uppercase tracking-[0.1em] text-ink-3">
                              {unitCount} units · {bp.waves.length} waves · {bp.autonomy}
                            </p>
                            <div className="mt-4 flex items-center justify-between gap-3">
                              <Link to={`/app/missions/new?sample=${bp.id}`} className="btn-primary btn-sm">
                                Use blueprint <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                              <Link to="/how-it-works" className="text-[13.5px] font-medium text-ink-3 hover:text-ink hover:underline underline-offset-4">
                                How waves work
                              </Link>
                            </div>
                          </div>
                        </div>
                      </article>
                    </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-paper-100 py-16">
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center md:px-10">
            <div>
              <h2 className="title text-[30px] text-ink sm:text-[36px]">Want to publish your own blueprint?</h2>
              <p className="mt-2 text-[15.5px] text-ink-2">Sign in to share templates with the Meridian community or start from scratch.</p>
            </div>
            <Link to="/app/blueprints" className="btn-primary h-11 px-6">
              Open Blueprints in Console <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
