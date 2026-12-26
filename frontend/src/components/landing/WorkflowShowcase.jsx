import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { Reveal, TiltCard } from "@/components/common/Motion";
import VideoShowcase from "@/components/common/VideoShowcase";
import { cn } from "@/lib/utils";

const VaultGateScene = lazy(() => import("@/components/three/VaultGateScene"));

const PILLARS = [
  {
    id: "vault",
    num: "01",
    title: "Context Vault",
    text: "Keep ADRs, API rules, and AGENTS.md in one place so every spec follows your conventions.",
    image: "/images/meridian-vault-monolith.jpg",
    alt: "Stacked marble and ivory vault slabs held with brass tabs",
  },
  {
    id: "plan",
    num: "02",
    title: "Parallel Waves",
    text: "Units in the same wave own separate files so agents never overwrite each other.",
    image: "/images/meridian-dag-sculpture.jpg",
    alt: "Ceramic work units connected by brass dependency paths on slate",
  },
  {
    id: "run",
    num: "03",
    title: "Local Agents",
    text: "Copy focused briefs straight into Claude Code, Codex CLI, or Cursor on your machine.",
    image: "/images/meridian-agent-dispatch.jpg",
    alt: "Engineering workstation displaying code beside a wave dependency graph",
  },
  {
    id: "review",
    num: "04",
    title: "Review Gate",
    text: "Audit each diff for criteria, leaked secrets, and unsafe SQL before marking it done.",
    image: "/images/meridian-review-gate.jpg",
    alt: "Emerald glass review gate scanning a ceramic work unit on brass rails",
  },
];

const GUARANTEES = [
  "Your repository stays on your machine — only specs and diffs are sent.",
  "File collision checks run automatically before you start a wave.",
  "Deterministic diff rules catch secrets, raw SQL, and missing tests.",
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

function GateFallback() {
  return (
    <img
      src="/images/meridian-control-plane.jpg"
      alt="Meridian architectural control plane with parallel work waves and emerald review gate"
      loading="lazy"
      className="h-full w-full rounded-xl object-cover"
    />
  );
}

export default function WorkflowShowcase() {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [webgl] = useState(hasWebGL);
  const [visible, setVisible] = useState(false);
  const [mounted3D, setMounted3D] = useState(false);
  const [ready, setReady] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    let onScreen = false;
    const sync = () => setVisible(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) setMounted3D(true);
        sync();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <>
      {/* Video + 4 visual workflow pillars */}
      <section className="bg-paper py-20 md:py-28">
        <div className="mx-auto max-w-[1380px] px-5 md:px-10">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <span className="eyebrow">From intent to verified diff</span>
                <h2 className="display mt-3 max-w-[20ch] text-[36px] text-ink sm:text-[50px]">
                  One calm workflow from spec to merge.
                </h2>
              </div>
              <Link to="/how-it-works" className="btn-ghost shrink-0 self-start lg:self-auto">
                Explore the full workflow <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="mt-10">
            <VideoShowcase
              src="/videos/architecture-reel.mp4"
              poster="/images/meridian-control-plane.jpg"
              title="Vault, parallel work graph, and review gate"
              caption="12-second silent loop"
            />
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 0.06}>
                <TiltCard className="h-full">
                  <Link
                    to={`/how-it-works#${item.id}`}
                    className="group card-editorial flex h-full flex-col overflow-hidden p-3.5"
                  >
                    <div className="img-frame aspect-[16/10]">
                      <img src={item.image} alt={item.alt} loading="lazy" />
                    </div>
                    <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-4">
                      <span className="font-mono text-[11.5px] text-sig-deep">{item.num}</span>
                      <h3 className="title mt-1 text-[22px] text-ink group-hover:underline">{item.title}</h3>
                      <p className="mt-2 text-[14.5px] leading-6 text-ink-2">{item.text}</p>
                    </div>
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Dark forest architectural 3D control-plane band */}
      <section className="relative overflow-hidden bg-forest-deep arch-grid-dark py-20 text-paper-50 md:py-28">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <Reveal>
            <span className="eyebrow-dark">Local-first architecture</span>
            <h2 className="display mt-3 max-w-[16ch] text-[36px] text-paper-50 sm:text-[50px]">
              Built for teams that ship real code.
            </h2>
            <p className="mt-4 max-w-[34rem] text-[16px] leading-7 text-paper-200/85">
              Meridian never clones your private repo or runs unattended scripts. It structures the plan and verifies every diff you submit.
            </p>
            <ul className="mt-7 space-y-3.5">
              {GUARANTEES.map((line) => (
                <li key={line} className="flex items-start gap-3 text-[15px] leading-6 text-paper-100">
                  <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-go text-white">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/security" className="btn h-11 bg-paper-50 px-6 text-[14.5px] font-semibold text-ink hover:bg-paper-100">
                Security &amp; boundaries <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/blueprints" className="btn h-11 border border-white/20 px-6 text-[14.5px] text-paper-100 hover:border-white/45 hover:bg-white/5">
                Browse blueprints
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div
              ref={stageRef}
              className="relative h-[320px] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-forest-mid via-forest to-forest-deep shadow-panel sm:h-[400px]"
            >
              {webgl ? (
                <ErrorBoundary fallback={<GateFallback />}>
                  {!ready && (
                    <div className="absolute inset-0">
                      <GateFallback />
                    </div>
                  )}
                  {mounted3D && (
                    <Suspense fallback={null}>
                      <div
                        className={cn("absolute inset-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
                        role="img"
                        aria-label="Interactive 3D Meridian review gate scanning a work unit over stacked vault slabs"
                      >
                        <VaultGateScene visible={visible} still={still} onReady={() => setReady(true)} />
                      </div>
                    </Suspense>
                  )}
                </ErrorBoundary>
              ) : (
                <GateFallback />
              )}
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 bg-forest-deep/75 px-4 py-2.5 text-[12.5px] text-paper-200 backdrop-blur">
                <span className="font-mono uppercase tracking-[0.12em] text-sig-light">Review Gate · 3D</span>
                <span className="text-paper-300">Move cursor to inspect</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
