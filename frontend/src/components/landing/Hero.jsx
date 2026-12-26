import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { SceneLoader } from "@/components/common/Loaders";
import { cn } from "@/lib/utils";

const withTimeout = (promise, ms) => Promise.race([promise, new Promise((done) => setTimeout(done, ms))]);

// The tile labels are drawn to canvas, so the fonts have to be there first.
const HeroScene = lazy(async () => {
  const [scene] = await Promise.all([
    import("@/components/three/HeroScene"),
    withTimeout(
      Promise.all([
        document.fonts.load('600 88px "Plus Jakarta Sans"'),
        document.fonts.load('500 62px "Plus Jakarta Sans"'),
        document.fonts.load('400 128px "Newsreader"'),
      ]).catch(() => null),
      2500,
    ),
  ]);
  return scene;
});

const STAGES = [
  ["spec", "01", "Spec", "Turn a request into clear pass/fail checks."],
  ["plan", "02", "Plan", "Split work into waves with separate file scopes."],
  ["run", "03", "Run", "Hand ready units to your local coding agents."],
  ["review", "04", "Review", "Check every diff before it counts as done."],
];

const FALLBACK = [
  ["Schema", "API spec", "Roles"],
  ["Export", "Access", "Screens"],
  ["Wire up", "Logging", "Tests"],
];

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** The same plan, drawn flat, for browsers that can't show the 3D scene. */
function FlatBoard() {
  return (
    <div className="grid h-full grid-cols-3 content-center gap-x-5 gap-y-3 px-2 lg:px-10">
      {FALLBACK.map((wave, i) => (
        <div key={i} className="space-y-3">
          <div className="text-[13px] font-medium text-ink-2">Wave {i + 1}</div>
          {wave.map((label) => (
            <div
              key={label}
              className={cn("rounded-md px-3 py-5 text-[14px] font-semibold shadow-card", i === 0 ? "bg-go text-white" : "bg-white text-ink")}
            >
              {label}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Hero() {
  const reduced = useReducedMotion();
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [webgl] = useState(hasWebGL);
  const [playing, setPlaying] = useState(!still);
  const [stage, setStage] = useState(still ? "run" : "spec");
  const [seek, setSeek] = useState(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const box = useRef(null);

  // Nothing is drawn while the scene is scrolled away or the tab is hidden.
  useEffect(() => {
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    if (box.current) observer.observe(box.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const enter = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
      };

  return (
    <section id="top" className="relative overflow-hidden bg-sage arch-grid pt-16 md:pt-[72px]">
      <div className="mx-auto grid max-w-[1380px] grid-cols-1 px-5 md:px-10 lg:min-h-[calc(100svh-210px)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-center">
        <motion.div {...enter} className="relative z-10 pt-10 lg:py-16">
          <span className="eyebrow">Control plane for coding agents</span>
          <h1 className="display mt-4 text-balance text-[42px] text-ink sm:text-[56px] xl:text-[68px]">
            Plan the work before your agents write the code.
          </h1>
          <p className="mt-5 max-w-[32rem] [text-wrap:pretty] text-[16.5px] leading-7 text-ink-2 md:text-[18px] md:leading-8">
            Meridian turns a goal into a spec, splits it into parallel units, and verifies every diff against the spec.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/app/missions/new" className="btn-primary h-12 px-7 text-[15px]">
              Start a mission <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#samples" className="btn h-12 border border-ink/25 bg-paper-50/60 px-6 text-[15px] text-ink hover:border-ink/60 hover:bg-paper-50">
              See sample plans
            </a>
          </div>
        </motion.div>

        <div ref={box} className="relative h-[330px] sm:h-[460px] lg:-mr-10 lg:h-full lg:min-h-[560px]">
          {webgl ? (
            <ErrorBoundary fallback={<FlatBoard />}>
              {!ready && (
                <div className="absolute inset-0 z-10 transition-opacity duration-500">
                  <SceneLoader />
                </div>
              )}
              <Suspense fallback={null}>
                <div
                  className={cn("absolute inset-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
                  role="img"
                  aria-label="A spec splits into nine units in three waves. Agents work through them, a gate checks each wave, and the units join back into one finished piece."
                >
                  <HeroScene
                    playing={playing}
                    visible={visible}
                    still={still}
                    seek={seek}
                    onStage={setStage}
                    onReady={() => setReady(true)}
                  />
                </div>
              </Suspense>
            </ErrorBoundary>
          ) : (
            <FlatBoard />
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[1380px] px-5 pb-9 md:px-10">
        <div className="relative grid grid-cols-2 gap-x-5 gap-y-5 lg:grid-cols-4">
          {STAGES.map(([id, num, title, text]) => {
            const on = webgl && id === stage;
            const Tag = webgl ? "button" : "div";
            return (
              <Tag
                key={id}
                {...(webgl && {
                  type: "button",
                  "aria-pressed": on,
                  onClick: () => {
                    setSeek({ id });
                    setStage(id);
                  },
                })}
                className={cn(
                  "flex flex-col items-start rounded-b-lg border-t-2 pt-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sig focus-visible:ring-offset-2 focus-visible:ring-offset-sage",
                  on ? "border-ink" : "border-ink/15",
                  webgl && !on && "hover:border-ink/40",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[11.5px] text-ink-3">{num}</span>
                  <span className="text-[16px] font-semibold text-ink">{title}</span>
                </span>
                <span className="mt-1 block max-w-[17rem] text-[14px] leading-[1.45] text-ink-2">{text}</span>
              </Tag>
            );
          })}
        </div>
        {webgl && !still && (
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper-50/70 px-3.5 py-1.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink/35 hover:bg-paper-50 hover:text-ink"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause 3D scene" : "Play 3D scene"}
          </button>
        )}
      </div>
    </section>
  );
}
