import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cpu,
  Database,
  Layers,
  MessageSquareHeart,
  Play,
  Plus,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { DEMO_MODE } from "@/lib/env";
import { useResource } from "@/hooks/useResource";
import { CountUp, Meter } from "@/components/common/Numbers";
import { AgentTag, PhaseBadge, RiskBadge } from "@/components/common/Badges";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { DashboardSkeleton } from "@/components/common/Loaders";
import { AGENTS, STATUSES, WORKFLOW_STEPS } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const EVENT_STYLE = {
  "mission.created": ["MSN", "Mission created", "bg-forest", "missions"],
  "mission.specced": ["SPC", "Spec compiled", "bg-forest", "missions"],
  "mission.planned": ["GRF", "Work graph planned", "bg-forest", "missions"],
  "mission.deleted": ["DEL", "Mission deleted", "bg-ink-4", "missions"],
  "unit.in_progress": ["RUN", "Unit started", "bg-sig", "units"],
  "unit.review": ["REV", "Sent to review", "bg-caution", "units"],
  "unit.done": ["MRG", "Unit verified", "bg-go", "units"],
  "unit.todo": ["QUE", "Unit re-queued", "bg-ink-4", "units"],
  "unit.created": ["ADD", "Unit added", "bg-forest", "units"],
  "review.pass": ["PAS", "Review passed", "bg-go", "reviews"],
  "review.needs_changes": ["CHG", "Changes requested", "bg-caution", "reviews"],
  "review.fail": ["FAL", "Review failed", "bg-stop", "reviews"],
  "vault.added": ["VLT", "Vault doc added", "bg-forest", "vault"],
  "vault.asked": ["ASK", "Vault queried", "bg-ink-3", "vault"],
  "vault.compiled": ["AGT", "AGENTS.md compiled", "bg-sig", "vault"],
};

function MetricCard({ label, value, sub, children, accent = false }) {
  return (
    <div className={cn("sheet flex min-w-0 flex-col justify-between p-5 sm:p-6", accent && "bg-forest text-paper-50")}>
      <span className={cn("label", accent && "text-sig-light")}>{label}</span>
      <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3">
        <div className={cn("display text-[42px] sm:text-[50px]", accent ? "text-paper-50" : "text-ink")}>{value}</div>
        {children}
      </div>
      {sub && <div className={cn("mt-2 font-mono text-[11px]", accent ? "text-paper-300/75" : "text-ink-3")}>{sub}</div>}
    </div>
  );
}

function QuickLauncher({ onCreated, onSeed, seeding }) {
  const [intent, setIntent] = useState("");
  const [creating, setCreating] = useState(false);

  const quickIdeas = [
    "Add date-filtered CSV & PDF invoice export with tenant RLS and 401 tests",
    "Add Okta SAML 2.0 SSO & SCIM user provisioning without breaking email login",
    "Build HMAC-verified webhook ingestion with dead-letter inspection and replay",
  ];

  const launch = async (e) => {
    e.preventDefault();
    const cleaned = intent.trim();
    if (cleaned.length < 8) {
      toast.error("Describe what you want to build in at least a short sentence.");
      return;
    }
    setCreating(true);
    try {
      const { data } = await api.post("/missions", { intent: cleaned, stack: ["TypeScript", "FastAPI", "PostgreSQL"] });
      toast.success("Mission created — compiling Specification Charter…");
      onCreated(data.id);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="sheet overflow-hidden border-forest/15 bg-forest text-paper-50">
      <div className="grid gap-5 p-6 lg:grid-cols-[1.45fr_auto] lg:items-center">
        <div>
          <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">
            <Rocket className="h-3.5 w-3.5" /> Quick Mission Launcher
          </div>
          <h2 className="font-serif text-[25px] leading-snug text-paper-50">
            Turn one sentence into a grounded spec, parallel work graph, and review gate
          </h2>
          <form onSubmit={launch} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder="e.g. Add date-filtered CSV invoice export with tenant auth and unit tests…"
              className="flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-paper-50 placeholder:text-paper-300/60 focus:border-sig-light focus:outline-none focus:ring-2 focus:ring-sig/30"
            />
            <button type="submit" disabled={creating} className="btn-signal shrink-0 px-6">
              {creating ? <Spinner /> : <Plus className="h-4 w-4" />} Launch &amp; Compile
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-paper-300/70">Try prompt:</span>
            {quickIdeas.map((idea, idx) => (
              <button
                key={idea}
                type="button"
                onClick={() => setIntent(idea)}
                className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-paper-200 transition-colors hover:border-sig-light hover:text-white"
              >
                Sample 0{idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:flex-col lg:items-end">
          <button
            type="button"
            onClick={() => onSeed("all")}
            disabled={seeding}
            className="btn bg-paper-50 text-forest hover:bg-sig-tint"
          >
            {seeding ? <Spinner /> : <Sparkles className="h-4 w-4 text-sig-deep" />} Load 3 Demo Missions
          </button>
          <Link
            to="/app/review"
            className="btn border border-white/20 bg-white/5 text-paper-100 hover:border-sig-light hover:bg-white/10"
          >
            <ShieldCheck className="h-4 w-4 text-sig-light" /> Open Review Gate
          </Link>
        </div>
      </div>
    </div>
  );
}

function WorkflowPipelineStrip() {
  return (
    <div className="sheet overflow-hidden">
      <div className="sheet-head bg-paper-100/65">
        <span className="label text-ink">How Meridian Works · 5-Step Engineering Pipeline</span>
        <span className="font-mono text-[10.5px] text-ink-3">Click any stage to jump directly</span>
      </div>
      <div className="grid divide-y divide-line sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
        {WORKFLOW_STEPS.map((s) => (
          <Link
            key={s.step}
            to={s.to}
            className="group flex flex-col justify-between p-4 transition-colors hover:bg-paper-100/60"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-forest px-2 py-0.5 font-mono text-[10px] font-semibold text-sig-light">
                  Step {s.step}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sig-deep" />
              </div>
              <div className="mt-2.5 font-serif text-[18px] leading-snug text-ink group-hover:text-sig-deep">
                {s.title}
              </div>
              <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-ink-3">{s.summary}</p>
            </div>
            <div className="mt-3 font-mono text-[10px] uppercase tracking-wider text-sig-deep">{s.where} →</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function AttentionQueue({ attention, onQuickMove, busyId }) {
  const [tab, setTab] = useState("in_review");
  const tabs = [
    { id: "in_review", label: "Waiting in Review", items: attention?.in_review || [], empty: "No units waiting for review right now." },
    { id: "ready", label: "Ready to Start", items: attention?.ready || [], empty: "No unblocked units queued. Plan a mission or finish upstream tasks." },
    { id: "needs_fix", label: "Needs Fixes", items: attention?.needs_fix || [], empty: "No failed or flagged units right now." },
  ];
  const current = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <div className="sheet overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper-100/60 px-5 py-3.5">
        <span className="label text-ink">Needs Your Attention</span>
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors",
                tab === t.id
                  ? "bg-forest text-paper-50"
                  : "border border-line-strong bg-paper-50 text-ink-3 hover:text-ink",
              )}
            >
              <span>{t.label}</span>
              <span className={cn("font-mono text-[10.5px]", tab === t.id ? "text-sig-light" : "text-ink-4")}>
                {t.items.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-line">
        {current.items.map((u) => (
          <div key={u.id} className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-paper-100/50 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-forest px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sig-light">{u.key}</span>
                <Link to={`/app/missions/${u.mission_id}`} className="truncate text-[14.5px] font-semibold text-ink hover:text-sig-deep">
                  {u.title}
                </Link>
                <RiskBadge risk={u.risk} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                <span className="truncate">{u.mission_title}</span>
                <span>·</span>
                <span className="font-mono text-[11px]">Wave {u.wave}</span>
                <AgentTag agent={u.agent} compact />
                {u.verdict && (
                  <span className="rounded-full bg-stop-tint px-2 py-0.5 font-mono text-[10px] font-semibold text-stop">
                    {u.verdict}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {tab === "ready" && (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() => onQuickMove(u, "in_progress")}
                  className="btn-primary btn-sm"
                >
                  {busyId === u.id ? <Spinner className="h-3 w-3" /> : <Play className="h-3 w-3" />} Start Unit
                </button>
              )}
              {tab === "in_review" && (
                <>
                  <Link to={`/app/review?unit=${u.id}&mission=${u.mission_id}`} className="btn-signal btn-sm">
                    <ShieldCheck className="h-3.5 w-3.5" /> Audit Diff
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => onQuickMove(u, "done")}
                    className="btn-ghost btn-sm"
                  >
                    {busyId === u.id ? <Spinner className="h-3 w-3" /> : <Check className="h-3.5 w-3.5" />} Verify
                  </button>
                </>
              )}
              {tab === "needs_fix" && (
                <Link to={`/app/review?unit=${u.id}&mission=${u.mission_id}`} className="btn-signal btn-sm">
                  <ShieldAlert className="h-3.5 w-3.5" /> Re-Audit
                </Link>
              )}
            </div>
          </div>
        ))}
        {!current.items.length && (
          <div className="px-6 py-7 text-center text-sm text-ink-3">{current.empty}</div>
        )}
      </div>
    </div>
  );
}

export default function CommandCenter() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useResource("/stats");
  const [seeding, setSeeding] = useState(false);
  const [busyUnitId, setBusyUnitId] = useState(null);
  const [activityFilter, setActivityFilter] = useState("all");
  const autoSeededRef = useRef(false);

  const seedWorkspace = async (preset = "all", silent = false) => {
    setSeeding(true);
    try {
      const res = await api.post(`/stats/seed-demo?preset=${preset}`);
      await reload();
      if (!silent) {
        toast.success("Sample workspace ready", {
          description: res.data.missions_created
            ? `Loaded ${res.data.missions_created} sample mission(s) & ${res.data.vault_docs_created} Context Vault standards.`
            : "Sample missions are already active in your workspace.",
          action: res.data.mission_id
            ? {
                label: "Open Mission",
                onClick: () => navigate(`/app/missions/${res.data.mission_id}`),
              }
            : undefined,
        });
      }
    } catch (err) {
      if (!silent) toast.error(errorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  // Auto-populate the 3 realistic demo missions once in local demo mode if the workspace starts completely empty
  useEffect(() => {
    if (!DEMO_MODE || loading || !data || autoSeededRef.current) return;
    if (data.missions === 0 && !sessionStorage.getItem("meridian_demo_autoseeded")) {
      autoSeededRef.current = true;
      sessionStorage.setItem("meridian_demo_autoseeded", "1");
      seedWorkspace("all", true);
    }
  }, [loading, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const quickMoveUnit = async (u, status) => {
    setBusyUnitId(u.id);
    try {
      await api.patch(`/units/${u.id}`, { status });
      toast.success(status === "done" ? `${u.key} marked verified` : `${u.key} started`);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyUnitId(null);
    }
  };

  const units = data?.units || {};
  const total = data?.units_total || 0;
  const merged = units.done || 0;
  const inFlight = (units.in_progress || 0) + (units.review || 0);
  const pct = total ? Math.round((merged / total) * 100) : 0;
  const reviews = data?.reviews || {};
  const reviewTotal = (reviews.PASS || 0) + (reviews["NEEDS CHANGES"] || 0) + (reviews.FAIL || 0);
  const tape = STATUSES.flatMap((s) => Array.from({ length: units[s.id] || 0 }, () => s));
  const runtime = data?.runtime || { data: "sqlite", ai: "mock", model: "local-deterministic", auth: "demo" };
  const reviewCandidate = data?.attention?.in_review?.[0];

  const storageLabel =
    runtime.data === "supabase"
      ? "Supabase Postgres (RLS)"
      : runtime.data === "sqlite"
        ? "SQLite (Persistent Local)"
        : "In-Memory Dev Store";

  const filteredActivity = useMemo(() => {
    const list = data?.activity || [];
    if (activityFilter === "all") return list;
    return list.filter((e) => (EVENT_STYLE[e.type]?.[3] || "other") === activityFilter);
  }, [data?.activity, activityFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          new Date().toLocaleDateString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).toUpperCase() + " · Operations Overview"
        }
        title="Command Center"
        description="Track active missions, follow the 5-step creation pipeline, dispatch collision-free agent waves, and verify returned diffs."
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Link to="/app/blueprints" className="btn-ghost">
              <Layers className="h-4 w-4" /> Blueprints
            </Link>
            <Link to="/app/missions/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New Mission
            </Link>
          </div>
        }
      />

      {/* Runtime Engine Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper-50 px-5 py-3 text-[12px]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-2 font-mono text-[11px] text-ink">
            <span className="h-2 w-2 rounded-full bg-go" />
            Control Plane Online
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <Database className="h-3.5 w-3.5 text-sig-deep" />
            Storage: <strong className="text-ink">{storageLabel}</strong>
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <Cpu className="h-3.5 w-3.5 text-sig-deep" />
            AI Engine:{" "}
            <strong className="text-ink">
              {runtime.ai === "openrouter" ? `OpenRouter (${runtime.model})` : "Domain-Aware Local Engine (BYOK Ready)"}
            </strong>
          </span>
        </div>
        <Link to="/app/vault" className="font-mono text-[11px] text-sig-deep hover:underline">
          {data?.vault_docs || 0} Context Vault standards →
        </Link>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <QuickLauncher
        seeding={seeding}
        onSeed={seedWorkspace}
        onCreated={(id) => navigate(`/app/missions/${id}?compile=1`)}
      />

      {/* Always-visible 5-Step Guided Creation Pipeline */}
      <WorkflowPipelineStrip />

      {(loading && !data) || seeding ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              accent
              label="Active Missions"
              value={<CountUp value={data?.active_missions || 0} />}
              sub={`${data?.missions || 0} total (${data?.shipped_missions || 0} shipped) · ${data?.vault_docs || 0} vault docs`}
            />
            <MetricCard
              label="Units in Flight"
              value={<CountUp value={inFlight} />}
              sub={`${units.in_progress || 0} active · ${units.review || 0} awaiting review`}
            />
            <MetricCard label="Verified & Merged" value={<CountUp value={merged} />} sub={`${pct}% of ${total} units`}>
              <Meter percent={pct} cells={10} className="mb-2 w-24" />
            </MetricCard>
            <MetricCard
              label="Tokens Verified"
              value={<CountUp value={data?.tokens?.done || 0} format={(v) => formatTokens(Math.round(v))} />}
              sub={`of ${formatTokens(data?.tokens?.estimated || 0)} est.${data?.tokens?.actual ? ` · ${formatTokens(data.tokens.actual)} actual` : ""}`}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              {/* Actionable Attention Queue */}
              <AttentionQueue attention={data?.attention} onQuickMove={quickMoveUnit} busyId={busyUnitId} />

              {/* Demo Sample Missions Portfolio */}
              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Workspace Missions &amp; Live Samples</span>
                  <Link to="/app/missions" className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-sig-deep hover:underline">
                    View all <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="divide-y divide-line">
                  {(data?.recent_missions || []).map((m) => (
                    <Link
                      key={m.id}
                      to={`/app/missions/${m.id}`}
                      className="group grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-paper-100/60 sm:grid-cols-[1fr_auto_150px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-serif text-[20px] text-ink group-hover:text-sig-deep">{m.title}</div>
                        <div className="mt-0.5 truncate text-[13px] text-ink-3">{m.description || m.intent}</div>
                      </div>
                      <PhaseBadge phase={m.phase} />
                      <div className="hidden sm:block">
                        <div className="mb-1.5 flex justify-between font-mono text-[10.5px] text-ink-3">
                          <span className="num">{m.progress.done}/{m.progress.total}</span>
                          <span className="num">{m.progress.percent}%</span>
                        </div>
                        <Meter percent={m.progress.percent} cells={12} />
                      </div>
                    </Link>
                  ))}
                  {!data?.recent_missions?.length && (
                    <div className="px-6 py-8 text-center text-sm text-ink-3">
                      No missions in this workspace yet.{" "}
                      <button
                        type="button"
                        onClick={() => seedWorkspace("all")}
                        className="font-medium text-sig-deep underline underline-offset-4"
                      >
                        Load the 3 sample missions
                      </button>{" "}
                      or{" "}
                      <Link to="/app/missions/new" className="font-medium text-sig-deep underline underline-offset-4">
                        create a new mission
                      </Link>
                      .
                    </div>
                  )}
                </div>
              </div>

              {/* Unit Telemetry Tape */}
              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Execution Wave Breakdown</span>
                  <span className="label num">{String(total).padStart(2, "0")} total units</span>
                </div>
                <div className="p-6">
                  <div className="flex min-h-[32px] flex-wrap gap-1">
                    {tape.map((s, i) => (
                      <span
                        key={i}
                        title={s.label}
                        className={cn("h-8 w-3 rounded-full", s.bar, s.id === "in_progress" && "animate-pulse")}
                      />
                    ))}
                    {!total && (
                      <span className="text-sm text-ink-3">
                        No work units yet. Click &ldquo;Load 3 Demo Missions&rdquo; above to populate sample waves.
                      </span>
                    )}
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 md:grid-cols-4">
                    {STATUSES.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 rounded-xl bg-paper-100/70 px-3 py-2 text-[13px]">
                        <span className={cn("h-2 w-2 rounded-full", s.bar)} />
                        <span className="text-ink-2">{s.label}</span>
                        <span className="num ml-auto font-mono font-semibold text-ink">{units[s.id] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Community Shortcuts */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Link to="/app/community" className="sheet-interactive group flex items-center gap-4 p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-deep">
                    <img src="/images/meridian-agent-dispatch.jpg" alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sig-deep">
                      <MessageSquareHeart className="h-3.5 w-3.5" /> Engineering Community
                    </div>
                    <div className="mt-0.5 font-serif text-lg text-ink">Read &amp; Share Write-Ups</div>
                    <div className="text-[12px] text-ink-3">Case studies, benchmarks &amp; reviews</div>
                  </div>
                </Link>
                <Link to="/app/guilds" className="sheet-interactive group flex items-center gap-4 p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-deep">
                    <img src="/images/meridian-dag-sculpture.jpg" alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-go">
                      <Users className="h-3.5 w-3.5" /> 6 Working Groups
                    </div>
                    <div className="mt-0.5 font-serif text-lg text-ink">Join Domain Groups</div>
                    <div className="text-[12px] text-ink-3">Systems, security, docs &amp; UI teams</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Right Rail: Interactive Review Gate Spotlight + Agent Distribution + Activity */}
            <div className="space-y-6">
              <div className="sheet overflow-hidden">
                <div className="relative h-40 overflow-hidden bg-forest-deep">
                  <img src="/images/meridian-review-gate.jpg" alt="Review Gate" className="h-full w-full object-cover opacity-90" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-transparent" />
                  <div className="absolute bottom-3.5 left-5 right-5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">
                      Interactive Demo · Step 05
                    </div>
                    <div className="mt-0.5 font-serif text-xl text-paper-50">Deterministic Diff Review Gate</div>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-[13px] leading-6 text-ink-2">
                    {reviewCandidate
                      ? `Unit ${reviewCandidate.key} (${reviewCandidate.title}) is waiting for diff audit. Test passing and failing diffs in one click.`
                      : "Audit any agent git diff for acceptance criteria evidence, hardcoded secrets, raw SQL, and scope drift."}
                  </p>
                  <Link
                    to={
                      reviewCandidate
                        ? `/app/review?unit=${reviewCandidate.id}&mission=${reviewCandidate.mission_id}`
                        : "/app/review"
                    }
                    className="btn-signal btn-sm mt-4 w-full"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {reviewCandidate ? `Audit ${reviewCandidate.key} in Review Gate` : "Try Sample Diff Audit"}
                  </Link>
                </div>
              </div>

              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Agent Routing &amp; Gate Verdicts</span>
                  <span className="label">units</span>
                </div>
                <div className="space-y-3 p-5">
                  {Object.entries(AGENTS).map(([id, a]) => {
                    const v = data?.agents?.[id] || 0;
                    return (
                      <div key={id} className="grid grid-cols-[100px_1fr_28px] items-center gap-3">
                        <span className="text-[13px] text-ink-2">{a.label}</span>
                        <div className="h-2.5 overflow-hidden rounded-full bg-paper-200">
                          <motion.div
                            className="h-full rounded-full bg-forest"
                            initial={{ width: 0 }}
                            animate={{ width: total ? `${(v / total) * 100}%` : 0 }}
                            transition={{ duration: 0.6 }}
                          />
                        </div>
                        <span className="num text-right font-mono text-[12px] text-ink">{v}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 border-t border-line bg-paper-100/50">
                  {[
                    ["PASS", "Passed", "text-go"],
                    ["NEEDS CHANGES", "Revisions", "text-caution-deep"],
                    ["FAIL", "Blocked", "text-stop"],
                  ].map(([k, label, cls], i) => (
                    <div key={k} className={cn("px-4 py-3.5", i < 2 && "border-r border-line")}>
                      <div className={cn("display text-[32px]", cls)}>{reviews[k] || 0}</div>
                      <div className="label mt-1">{label}</div>
                    </div>
                  ))}
                </div>
                {!reviewTotal && (
                  <p className="border-t border-line px-5 py-2.5 font-mono text-[11px] text-ink-3">
                    Review Gate results appear here after your first diff audit.
                  </p>
                )}
              </div>

              <div className="sheet overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <span className="label text-ink">Activity Log</span>
                  <div className="flex flex-wrap gap-1">
                    {[
                      ["all", "All"],
                      ["missions", "Missions"],
                      ["units", "Units"],
                      ["reviews", "Reviews"],
                      ["vault", "Vault"],
                    ].map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActivityFilter(id)}
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[9.5px] transition-colors",
                          activityFilter === id ? "bg-forest text-paper-50" : "bg-paper-100 text-ink-3 hover:text-ink",
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <ol className="max-h-[340px] divide-y divide-line overflow-y-auto font-mono text-[12px]">
                  {filteredActivity.map((e, i) => {
                    const [code, label, sq] = EVENT_STYLE[e.type] || ["EVT", e.type, "bg-ink-3"];
                    return (
                      <li
                        key={`${e.at}-${i}`}
                        className="grid grid-cols-[52px_1fr_auto] items-start gap-3 px-4 py-3"
                      >
                        <span className="flex items-center gap-1.5 pt-0.5 text-[10px] text-ink-2">
                          <span className={cn("h-2 w-2 shrink-0 rounded-full", sq)} />
                          {code}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-sans text-[13px] font-semibold text-ink">{label}</span>
                          <span className="block truncate text-[11.5px] text-ink-3">{e.text}</span>
                        </span>
                        <span className="shrink-0 text-[10.5px] text-ink-4">{timeAgo(e.at)}</span>
                      </li>
                    );
                  })}
                  {!filteredActivity.length && (
                    <li className="px-5 py-5 text-ink-3">No matching workspace events yet.</li>
                  )}
                </ol>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
