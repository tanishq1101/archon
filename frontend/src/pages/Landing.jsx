import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  GitFork,
  Heart,
  Layers,
  MessageSquare,
  Network,
  Pause,
  Play,
  ScrollText,
  ShieldCheck,
  Star,
  Users,
  X,
} from "lucide-react";
import MarketingNav from "@/components/layout/MarketingNav";
import Footer from "@/components/layout/Footer";
import VideoShowcase from "@/components/common/VideoShowcase";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/common/Motion";
import { CountUp } from "@/components/common/Numbers";
import { useAuth } from "@/context/AuthContext";
import { EDITORIAL_GALLERY, SHOWCASE_VIDEOS } from "@/lib/constants";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "spec",
    num: "01",
    title: "Specification Charter",
    subtitle: "Intent compiled into falsifiable acceptance checks",
    description:
      "Every mission opens with an institutional specification grounded in your Context Vault — defining objective, explicit non-goals, interface contracts, and behavioral invariants before a single agent edits code.",
    image: "/images/orchestration-studio.jpg",
    icon: ScrollText,
    metrics: [
      ["Grounded Citations", "100% Vault-backed"],
      ["Check Format", "Machine-verifiable"],
      ["Editability", "Live collaborative markdown"],
    ],
  },
  {
    id: "graph",
    num: "02",
    title: "Parallel Work Graph",
    subtitle: "Collision-free DAG waves across any coding agent",
    description:
      "Archon decomposes the charter into 5 to 12 self-contained units with explicit file ownership boundaries, verify commands, and token budgets. Dependency cycles are rejected automatically; parallel waves run safely.",
    image: "/images/blueprint-distributed.jpg",
    icon: Network,
    metrics: [
      ["Collision Rate", "0% overlapping paths"],
      ["Supported Agents", "Claude Code · Codex · Cursor"],
      ["Critical Path", "Computed dynamically"],
    ],
  },
  {
    id: "vault",
    num: "03",
    title: "Institutional Vault",
    subtitle: "Living ADRs compiled into AGENTS.md",
    description:
      "Architecture decisions, API envelopes, and security runbooks live in one curated archive. Ranked retrieval grounds every spec and compiles a deterministic AGENTS.md file every agent reads at startup.",
    image: "/images/blueprint-knowledge.jpg",
    icon: BookOpenCheck,
    metrics: [
      ["Provenance", "Verbatim document citations"],
      ["Distribution", "One-click AGENTS.md export"],
      ["Scope", "Global or mission-specific"],
    ],
  },
  {
    id: "gate",
    num: "04",
    title: "Deterministic Review Gate",
    subtitle: "Nothing merges on an agent's word alone",
    description:
      "Paste any agent diff or branch output. The Review Gate audits every acceptance criterion against line-level evidence, flags leaked secrets, SQL injection, and missing tests, and issues a stamped verdict.",
    image: "/images/blueprint-security.jpg",
    icon: ShieldCheck,
    metrics: [
      ["Verdict States", "PASS · NEEDS CHANGES · FAIL"],
      ["Security Checks", "Secrets, AuthZ & Injection"],
      ["Audit Trail", "Stored per mission unit"],
    ],
  },
];

const GOVERNANCE_SPECS = [
  ["Execution Model", "Archon orchestrates, scopes, and verifies. Your agents continue running cleanly in your own environment."],
  ["Agent Compatibility", "Universal markdown handoffs compatible with Claude Code, Codex CLI, Cursor, Copilot, Gemini CLI, and Aider."],
  ["Model Routing", "Bring your own OpenRouter key with automatic fallback chains across frontier models."],
  ["Tenant Isolation", "Row-level tenant isolation across missions, work graphs, vault records, and review verdicts."],
  ["Token Governance", "Every decomposed unit carries an upfront token estimate and hard mission budget telemetry."],
  ["Collective Licensing", "Publish sanitized blueprints and architectural dispatches to the Collective; keep private vaults strictly isolated."],
];

const FALLBACK_OVERVIEW = {
  metrics: { builders: 6455, blueprints: 183, verified_merges: 42890, active_guilds: 6 },
  featured_posts: [
    {
      id: "post-01",
      title: "Zero-Collision Multi-Agent Refactors Across 400+ TypeScript Modules",
      summary: "Partitioning a monolithic billing API into 11 orthogonal agent waves with strict file ownership boundaries.",
      category: "Architecture",
      cover: "/images/hero-atrium.jpg",
      author: { name: "Elena Vance", role: "Principal Systems Architect", initials: "EV" },
      likes: 148,
      comments: [{}, {}],
    },
    {
      id: "post-02",
      title: "Designing Deterministic Review Gates for Regulated FinTech Diffs",
      summary: "Turning SOC2, PCI-DSS, and internal audit policies into executable acceptance checks inside Archon.",
      category: "Security Gates",
      cover: "/images/blueprint-security.jpg",
      author: { name: "Marcus Osei", role: "VP Security Engineering", initials: "MO" },
      likes: 119,
      comments: [{}],
    },
    {
      id: "post-04",
      title: "Benchmarking Parallel Agent Waves: 3x Delivery at Half the Token Spend",
      summary: "Empirical findings from 84 production missions comparing monolithic prompts against DAG work graphs.",
      category: "Research",
      cover: "/images/blueprint-distributed.jpg",
      author: { name: "Kenji Takahashi", role: "Principal Researcher", initials: "KT" },
      likes: 176,
      comments: [{}],
    },
  ],
  featured_blueprints: [
    { id: "bp-01", title: "Zero-Downtime Multi-Tenant Ledger Engine", category: "Financial Systems", cover: "/images/blueprint-ledger.jpg", waves: 4, units_count: 9, stars: 342, forks: 89, stack: ["TypeScript", "PostgreSQL", "FastAPI"] },
    { id: "bp-02", title: "Enterprise SAML & SCIM Identity Federation", category: "Security & Auth", cover: "/images/blueprint-security.jpg", waves: 3, units_count: 8, stars: 287, forks: 74, stack: ["Next.js", "PostgreSQL", "Clerk"] },
    { id: "bp-03", title: "Autonomous Incident Timeline Orchestrator", category: "Infrastructure", cover: "/images/compute-sanctuary.jpg", waves: 3, units_count: 10, stars: 231, forks: 63, stack: ["Python", "FastAPI", "React"] },
    { id: "bp-04", title: "Distributed Event Mesh & Replay Pipeline", category: "Distributed Systems", cover: "/images/blueprint-distributed.jpg", waves: 4, units_count: 11, stars: 418, forks: 112, stack: ["Go", "PostgreSQL", "Redis"] },
    { id: "bp-05", title: "Institutional Research Archive & Citations", category: "Knowledge & AI", cover: "/images/blueprint-knowledge.jpg", waves: 3, units_count: 7, stars: 195, forks: 49, stack: ["Python", "React", "Supabase"] },
    { id: "bp-06", title: "Parallel Design Token Migration Swarm", category: "Design Systems", cover: "/images/blueprint-swarm.jpg", waves: 4, units_count: 9, stars: 264, forks: 81, stack: ["React", "Vite", "TypeScript"] },
  ],
  guilds: [
    { id: "guild-systems", name: "Distributed Systems Guild", members: 1420, blueprints: 38, cover: "/images/compute-sanctuary.jpg", lead: "Elena Vance" },
    { id: "guild-verification", name: "Verification & Security Audit", members: 985, blueprints: 29, cover: "/images/blueprint-security.jpg", lead: "Marcus Osei" },
    { id: "guild-context", name: "Context & Knowledge Architecture", members: 1160, blueprints: 31, cover: "/images/blueprint-knowledge.jpg", lead: "Amara Patel" },
    { id: "guild-capital", name: "Quantitative & Capital Systems", members: 760, blueprints: 24, cover: "/images/fund-boardroom.jpg", lead: "Soren Lindqvist" },
    { id: "guild-craft", name: "Editorial Craft & Design Eng", members: 1290, blueprints: 42, cover: "/images/glass-pavilion.jpg", lead: "Claire Beaumont" },
    { id: "guild-economics", name: "Agent Economics & Benchmarks", members: 840, blueprints: 19, cover: "/images/blueprint-distributed.jpg", lead: "Kenji Takahashi" },
  ],
};

function HeroSection({ metrics }) {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const heroRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [filmOpen, setFilmOpen] = useState(false);

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const videoScale = useTransform(scrollYProgress, [0, 1], [1.0, 1.12]);
  const videoY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <section ref={heroRef} className="relative min-h-[96svh] overflow-hidden bg-forest-deep text-paper-50">
      {/* Parallax Full-Bleed Cinema Video Backdrop */}
      <motion.div style={{ scale: videoScale, y: videoY }} className="absolute inset-0">
        <video
          ref={videoRef}
          src={SHOWCASE_VIDEOS.hero.src}
          poster={SHOWCASE_VIDEOS.hero.poster}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-deep/70 via-forest-deep/40 to-forest-deep/95" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/80 via-forest-deep/30 to-transparent" />
      </motion.div>

      <motion.div
        style={{ opacity: contentOpacity }}
        className="relative z-10 mx-auto flex min-h-[96svh] max-w-[1380px] flex-col justify-between px-5 pb-10 pt-28 md:px-10 md:pt-36"
      >
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 flex items-center gap-3"
          >
            <span className="h-px w-10 bg-sig-light" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-sig-light">
              Archon Capital-Grade Agentic Platform &amp; Collective
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="display text-[48px] text-paper-50 sm:text-[68px] lg:text-[84px]"
          >
            Autonomous code,
            <br />
            governed with{" "}
            <span className="italic text-sig-light">institutional</span> precision.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 max-w-xl text-[16.5px] leading-8 text-paper-200/85 md:text-[18px]"
          >
            Archon unifies specification charters, parallel multi-agent work graphs, deterministic review gates, and a
            curated community of builders sharing battle-tested agent blueprints.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-wrap items-center gap-3.5"
          >
            <Link
              to={user ? "/app" : "/sign-in"}
              className="btn h-12 bg-paper-50 px-7 text-[14.5px] font-semibold text-forest hover:bg-sig-tint"
            >
              Open the Console <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/app/community"
              className="btn h-12 border border-white/25 bg-white/10 px-7 text-[14.5px] text-paper-50 backdrop-blur-md hover:border-sig-light hover:bg-white/15"
            >
              Join the Collective
            </Link>
            <button
              type="button"
              onClick={() => setFilmOpen(true)}
              className="btn h-12 border border-transparent px-4 text-[13.5px] text-sig-light hover:text-paper-50"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full border border-sig-light/50 bg-sig/15">
                <Play className="ml-0.5 h-3.5 w-3.5" />
              </span>
              Watch Film (0:14)
            </button>
          </motion.div>
        </div>

        {/* Institutional Telemetry Strip + Video Playback Control */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="mt-16 border-t border-white/15 pt-7"
        >
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-center">
            {[
              ["Active Builders", metrics.builders, "across 6 guilds"],
              ["Shared Blueprints", metrics.blueprints, "verified playbooks"],
              ["Gated Merges", metrics.verified_merges, "zero-collision waves"],
              ["First-Pass Rate", 89, "% acceptance parity"],
            ].map(([label, val, sub]) => (
              <div key={label}>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper-300/65">{label}</div>
                <div className="mt-1 font-serif text-[32px] leading-none text-paper-50 md:text-[38px]">
                  <CountUp value={val} />
                  {label === "First-Pass Rate" && <span className="text-[22px] text-sig-light">%</span>}
                </div>
                <div className="mt-1 text-[12px] text-paper-300/60">{sub}</div>
              </div>
            ))}

            <div className="col-span-2 flex items-center justify-end gap-2.5 sm:col-span-4 lg:col-span-1">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-forest-deep/65 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-paper-100 backdrop-blur-md transition-colors hover:border-sig-light"
              >
                {playing ? <Pause className="h-3.5 w-3.5 text-sig-light" /> : <Play className="h-3.5 w-3.5 text-sig-light" />}
                {playing ? "Pause Reel" : "Play Reel"}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Fullscreen Hero Film Modal */}
      <AnimatePresence>
        {filmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFilmOpen(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-forest-deep shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">Keynote Showcase</div>
                  <div className="font-serif text-xl text-paper-50">Archon · The Institutional Agentic Platform</div>
                </div>
                <button
                  type="button"
                  onClick={() => setFilmOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-paper-200 hover:border-sig-light hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <video src={SHOWCASE_VIDEOS.hero.src} poster={SHOWCASE_VIDEOS.hero.poster} controls autoPlay loop className="aspect-video w-full object-cover" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function ThesisSection() {
  const triptych = [
    { src: "/images/fund-boardroom.jpg", tag: "01 · Mandate", title: "Architectural Discipline", sub: "Every mission starts from explicit non-goals and verifiable contracts." },
    { src: "/images/orchestration-studio.jpg", tag: "02 · Orchestration", title: "Calm Parallel Topology", sub: "Orthogonal file scopes let five agents build concurrently without conflict." },
    { src: "/images/blueprint-ledger.jpg", tag: "03 · Certainty", title: "Auditable Delivery", sub: "Token telemetry, criterion-level diff verdicts, and permanent provenance." },
  ];

  return (
    <section id="thesis" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Thesis &amp; Philosophy</span>
            </div>
            <h2 className="display text-[38px] text-ink sm:text-[50px] lg:text-[58px]">
              Speed without governance creates <span className="italic text-sig-deep">compounding</span> technical debt.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-[16px] leading-8 text-ink-2">
              Modern coding agents can author thousands of lines before noon — yet fail at the three disciplines that
              define institutional software: shared context, non-overlapping boundaries, and independent proof that a
              change is safe to ship. Archon brings private-fund rigor to autonomous engineering.
            </p>
          </Reveal>
        </div>

        <StaggerGroup className="mt-14 grid gap-6 md:grid-cols-3">
          {triptych.map((card) => (
            <StaggerItem key={card.title}>
              <div className="sheet-interactive group overflow-hidden p-3">
                <div className="media-frame aspect-[4/3]">
                  <img src={card.src} alt={card.title} loading="lazy" />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-deep/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light backdrop-blur-md">
                    {card.tag}
                  </span>
                </div>
                <div className="px-3 pb-3 pt-5">
                  <h3 className="title text-[25px] text-ink">{card.title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-ink-3">{card.sub}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}

function ArchitectureSection() {
  const [activeId, setActiveId] = useState("spec");
  const active = STAGES.find((s) => s.id === activeId) || STAGES[0];

  return (
    <section id="architecture" className="scroll-mt-20 border-b border-line bg-paper-100/70 py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Platform Architecture Film</span>
            </div>
            <h2 className="display text-[38px] text-ink sm:text-[50px]">
              Four verifiable stages from single sentence to merged release.
            </h2>
            <p className="mt-4 max-w-lg text-[15.5px] leading-7 text-ink-3">
              Explore the orchestration lifecycle in motion, then inspect each discipline below to see how Archon keeps
              multiple coding agents aligned.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/app/missions/new" className="btn-primary">
                Launch a Mission <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/app/blueprints" className="btn-ghost">
                Browse Blueprints
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <VideoShowcase
              src={SHOWCASE_VIDEOS.architecture.src}
              poster={SHOWCASE_VIDEOS.architecture.poster}
              eyebrow="Architecture Reel · 02"
              title="Specification, Parallel Waves & Review Gate"
              duration={SHOWCASE_VIDEOS.architecture.duration}
            />
          </Reveal>
        </div>

        {/* Interactive 4-Stage Selector */}
        <div className="mt-16 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <div className="space-y-2.5">
            {STAGES.map((stage) => {
              const on = stage.id === activeId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveId(stage.id)}
                  className={cn(
                    "group flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-300",
                    on
                      ? "border-forest bg-forest text-paper-50 shadow-card"
                      : "border-line bg-paper-50 text-ink hover:border-line-strong hover:bg-paper-50",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl font-mono text-xs font-semibold transition-colors",
                      on ? "bg-sig text-white" : "bg-paper-100 text-ink-3 group-hover:text-ink",
                    )}
                  >
                    {stage.num}
                  </span>
                  <div className="min-w-0">
                    <div className={cn("font-serif text-[21px] leading-snug", on ? "text-paper-50" : "text-ink")}>
                      {stage.title}
                    </div>
                    <div className={cn("mt-1 text-[13px] leading-5", on ? "text-paper-200/80" : "text-ink-3")}>
                      {stage.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="sheet overflow-hidden"
            >
              <div className="grid h-full md:grid-cols-[1.1fr_1fr]">
                <div className="relative min-h-[260px] overflow-hidden bg-forest-deep">
                  <img src={active.image} alt={active.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-forest-deep/75 px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider text-sig-light backdrop-blur-md">
                    <active.icon className="h-3.5 w-3.5" /> Stage {active.num}
                  </div>
                </div>
                <div className="flex flex-col justify-between p-7 md:p-8">
                  <div>
                    <div className="label text-sig-deep">{active.subtitle}</div>
                    <h3 className="title mt-2.5 text-[32px] text-ink">{active.title}</h3>
                    <p className="mt-4 text-[14.5px] leading-7 text-ink-2">{active.description}</p>
                  </div>
                  <dl className="mt-7 space-y-3 border-t border-line pt-5">
                    {active.metrics.map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-4 text-[13px]">
                        <dt className="text-ink-3">{k}</dt>
                        <dd className="font-mono text-[12px] font-medium text-ink">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function EditorialGallerySection() {
  const categories = ["All", "Architecture", "Systems", "Verification", "Workspaces", "Monograph"];
  const [cat, setCat] = useState("All");
  const [expanded, setExpanded] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const filtered = cat === "All" ? EDITORIAL_GALLERY : EDITORIAL_GALLERY.filter((g) => g.category === cat);
  const visible = expanded ? filtered : filtered.slice(0, 12);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i + 1) % filtered.length);
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i - 1 + filtered.length) % filtered.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, filtered.length]);

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <section id="gallery" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Visual Monograph · {EDITORIAL_GALLERY.length} Plates</span>
            </div>
            <h2 className="display text-[38px] text-ink sm:text-[52px]">
              Spaces, systems &amp; studies in architectural calm.
            </h2>
          </Reveal>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCat(c);
                  setExpanded(false);
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-all",
                  cat === c
                    ? "bg-forest text-paper-50 shadow-sm"
                    : "border border-line-strong bg-paper-50 text-ink-3 hover:border-ink/40 hover:text-ink",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <motion.div layout className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((item, idx) => (
              <motion.button
                key={item.id}
                layout
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.28), ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setLightboxIdx(idx)}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border border-line bg-paper-50 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover",
                  idx === 0 && cat === "All" && "sm:col-span-2",
                )}
              >
                <div className={cn("relative overflow-hidden bg-forest-deep", idx === 0 && cat === "All" ? "aspect-[16/9]" : "aspect-[4/3]")}>
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="absolute right-3 top-3 rounded-full bg-forest-deep/70 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper-100 backdrop-blur-md">
                    {item.category}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-serif text-[19px] text-ink">{item.title}</h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sig-deep" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-ink-3">{item.caption}</p>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>

        {filtered.length > 12 && (
          <div className="mt-10 text-center">
            <button type="button" onClick={() => setExpanded((v) => !v)} className="btn-ghost px-7">
              {expanded ? "Show Compact Selection" : `View All ${filtered.length} Editorial Plates`}
            </button>
          </div>
        )}
      </div>

      {/* Editorial Lightbox */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-forest-deep/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-forest shadow-2xl"
            >
              <div className="relative aspect-[16/10] bg-forest-deep">
                <img src={activePhoto.src} alt={activePhoto.title} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-forest-deep/75 text-paper-50 backdrop-blur-md hover:bg-forest"
                  aria-label="Close lightbox"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i - 1 + filtered.length) % filtered.length)}
                  className="absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-forest-deep/75 text-paper-50 backdrop-blur-md hover:bg-forest"
                  aria-label="Previous plate"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i + 1) % filtered.length)}
                  className="absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-forest-deep/75 text-paper-50 backdrop-blur-md hover:bg-forest"
                  aria-label="Next plate"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center">
                <div>
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
                    {activePhoto.category} · Plate {String(lightboxIdx + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}
                  </div>
                  <div className="mt-1 font-serif text-2xl text-paper-50">{activePhoto.title}</div>
                  <p className="mt-1 text-sm text-paper-200/75">{activePhoto.caption}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function CollectiveSection({ overview }) {
  return (
    <section id="collective" className="scroll-mt-20 border-b border-line bg-forest-deep py-24 text-paper-50 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        {/* Collective Header + Community Showcase Video */}
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <Reveal>
            <VideoShowcase
              src={SHOWCASE_VIDEOS.community.src}
              poster={SHOWCASE_VIDEOS.community.poster}
              eyebrow="Collective Film · 03"
              title="Inside the Archon Engineering Collective"
              duration={SHOWCASE_VIDEOS.community.duration}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig-light" />
              <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-sig-light">
                Global Agentic Community
              </span>
            </div>
            <h2 className="display text-[38px] text-paper-50 sm:text-[50px]">
              Build alongside principal architects &amp; verified guilds.
            </h2>
            <p className="mt-5 text-[15.5px] leading-8 text-paper-200/80">
              Archon is more than a solo orchestration tool — it is an active engineering collective. Publish real
              post-mortems, fork community-verified agent blueprints directly into your console, and collaborate inside
              specialized domain guilds.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/app/community" className="btn-signal h-11 px-6">
                Open Community Hub <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/app/guilds"
                className="btn h-11 border border-white/20 bg-white/5 px-6 text-paper-50 hover:border-sig-light hover:bg-white/10"
              >
                Explore 6 Guilds
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Shared Agent Blueprints Preview */}
        <div className="mt-20">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">Verified Playbooks</div>
              <h3 className="title mt-1.5 text-[32px] text-paper-50">Community Blueprints Ready to Clone</h3>
            </div>
            <Link to="/app/blueprints" className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-wider text-sig-light hover:text-paper-50">
              View full library <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {overview.featured_blueprints.map((bp) => (
              <Link
                key={bp.id}
                to="/app/blueprints"
                className="group overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/80 transition-all duration-300 hover:-translate-y-1 hover:border-sig-light/50"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={bp.cover}
                    alt={bp.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/15 to-transparent" />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-deep/75 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-sig-light backdrop-blur-md">
                    {bp.category}
                  </span>
                  <div className="absolute bottom-3 left-3.5 flex items-center gap-3 font-mono text-[11px] text-paper-200">
                    <span>{bp.waves} Waves</span>
                    <span>·</span>
                    <span>{bp.units_count} Units</span>
                  </div>
                </div>
                <div className="p-5">
                  <h4 className="font-serif text-[21px] leading-snug text-paper-50 group-hover:text-sig-light">
                    {bp.title}
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(bp.stack || []).slice(0, 3).map((s) => (
                      <span key={s} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10.5px] text-paper-200/80">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 font-mono text-[11px] text-paper-300/75">
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-sig-light" /> {bp.stars}</span>
                      <span className="flex items-center gap-1"><GitFork className="h-3.5 w-3.5" /> {bp.forks}</span>
                    </span>
                    <span className="text-sig-light">Clone →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Community Dispatches & Guilds Row */}
        <div className="mt-20 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="title text-[28px] text-paper-50">Latest Engineering Dispatches</h3>
              <Link to="/app/community" className="font-mono text-[11px] uppercase tracking-wider text-sig-light hover:text-paper-50">
                All dispatches →
              </Link>
            </div>
            <div className="space-y-4">
              {overview.featured_posts.slice(0, 3).map((p) => (
                <Link
                  key={p.id}
                  to="/app/community"
                  className="group grid gap-4 overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/70 p-3.5 transition-all hover:border-sig-light/45 sm:grid-cols-[160px_1fr]"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl sm:aspect-auto sm:h-full">
                    <img src={p.cover} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="flex flex-col justify-between py-1 pr-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light">{p.category}</span>
                      <h4 className="mt-1 font-serif text-[20px] leading-snug text-paper-50 group-hover:text-sig-light">{p.title}</h4>
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-6 text-paper-200/75">{p.summary}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[12px] text-paper-300/70">
                      <span>{p.author?.name} · {p.author?.role}</span>
                      <span className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-sig-light" /> {p.likes}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {p.comments?.length || 0}</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="title text-[28px] text-paper-50">Specialized Guilds</h3>
              <Link to="/app/guilds" className="font-mono text-[11px] uppercase tracking-wider text-sig-light hover:text-paper-50">
                Join a guild →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {overview.guilds.map((g) => (
                <Link
                  key={g.id}
                  to="/app/guilds"
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-forest-mid/80 p-4 transition-all hover:border-sig-light/50"
                >
                  <div className="mb-3 aspect-[16/9] overflow-hidden rounded-xl">
                    <img src={g.cover} alt={g.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="font-serif text-[18px] leading-snug text-paper-50 group-hover:text-sig-light">{g.name}</div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-paper-300/75">
                    <span className="flex items-center gap-1"><Users className="h-3 w-3 text-sig-light" /> {g.members.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> {g.blueprints}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function GovernanceSection() {
  return (
    <section id="governance" className="scroll-mt-20 border-b border-line bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-start">
          <Reveal>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-sig" />
              <span className="label text-sig-deep">Institutional Standards</span>
            </div>
            <h2 className="display text-[38px] text-ink sm:text-[48px]">
              Engineered for sovereign security &amp; auditability.
            </h2>
            <div className="media-frame mt-8 aspect-[4/3] shadow-card">
              <img src="/images/compute-sanctuary.jpg" alt="Compute Sanctuary" loading="lazy" />
            </div>
          </Reveal>

          <div className="sheet overflow-hidden">
            <dl>
              {GOVERNANCE_SPECS.map(([title, body]) => (
                <div
                  key={title}
                  className="grid gap-2 border-b border-line px-6 py-5 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-6 sm:px-8"
                >
                  <dt className="flex items-start gap-2 pt-0.5 text-[13.5px] font-semibold text-ink">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-go" />
                    {title}
                  </dt>
                  <dd className="text-[14.5px] leading-7 text-ink-2">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  const { user } = useAuth();
  return (
    <section className="relative overflow-hidden bg-forest-deep py-28 text-paper-50 md:py-36">
      <img
        src="/images/glass-pavilion.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/65 to-forest-deep/80" />
      <div className="relative z-10 mx-auto max-w-[1380px] px-5 text-center md:px-10">
        <Reveal>
          <div className="mx-auto mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-sig-light" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-sig-light">Begin Your First Mission</span>
            <span className="h-px w-8 bg-sig-light" />
          </div>
          <h2 className="display mx-auto max-w-4xl text-[44px] text-paper-50 sm:text-[64px] lg:text-[76px]">
            Give your autonomous agents an <span className="italic text-sig-light">institutional</span> charter.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[16px] leading-8 text-paper-200/80">
            Launch locally in seconds with zero credentials, compile your first work graph, and collaborate inside the
            Archon Collective.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3.5">
            <Link
              to={user ? "/app" : "/sign-in"}
              className="btn h-12 bg-paper-50 px-8 text-[15px] font-semibold text-forest hover:bg-sig-tint"
            >
              Open the Console <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/app/community"
              className="btn h-12 border border-white/25 bg-white/10 px-8 text-[15px] text-paper-50 backdrop-blur-md hover:border-sig-light"
            >
              Explore Community Hub
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Landing() {
  const [overview, setOverview] = useState(FALLBACK_OVERVIEW);

  useEffect(() => {
    let active = true;
    api
      .get("/community/overview")
      .then((res) => {
        if (active && res.data?.metrics) setOverview(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <MarketingNav transparent />
      <main>
        <HeroSection metrics={overview.metrics} />
        <ThesisSection />
        <ArchitectureSection />
        <EditorialGallerySection />
        <CollectiveSection overview={overview} />
        <GovernanceSection />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
