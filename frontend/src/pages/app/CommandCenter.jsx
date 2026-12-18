import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Layers, MessageSquareHeart, Plus, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { CountUp, Meter } from "@/components/common/Numbers";
import { PhaseBadge } from "@/components/common/Badges";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import VideoShowcase from "@/components/common/VideoShowcase";
import { AGENTS, SHOWCASE_VIDEOS, STATUSES } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const EVENT_STYLE = {
  "mission.created": ["MSN", "Mission created", "bg-forest"],
  "mission.specced": ["SPC", "Spec compiled", "bg-forest"],
  "mission.planned": ["GRF", "Work graph planned", "bg-forest"],
  "mission.deleted": ["DEL", "Mission deleted", "bg-ink-4"],
  "unit.in_progress": ["RUN", "Unit active", "bg-sig"],
  "unit.review": ["REV", "Sent to review", "bg-caution"],
  "unit.done": ["MRG", "Unit verified", "bg-go"],
  "unit.todo": ["QUE", "Unit re-queued", "bg-ink-4"],
  "unit.created": ["ADD", "Unit added", "bg-forest"],
  "review.pass": ["PAS", "Review passed", "bg-go"],
  "review.needs_changes": ["CHG", "Changes requested", "bg-caution"],
  "review.fail": ["FAL", "Review failed", "bg-stop"],
  "vault.added": ["VLT", "Vault doc added", "bg-forest"],
  "vault.asked": ["ASK", "Vault queried", "bg-ink-3"],
  "vault.compiled": ["AGT", "AGENTS.md compiled", "bg-sig"],
};

function MetricCard({ label, value, sub, children, accent = false }) {
  return (
    <div className={cn("sheet flex min-w-0 flex-col justify-between p-5 sm:p-6", accent && "bg-forest text-paper-50")}>
      <span className={cn("label", accent && "text-sig-light")}>{label}</span>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className={cn("display text-[44px] sm:text-[52px]", accent ? "text-paper-50" : "text-ink")}>{value}</div>
        {children}
      </div>
      {sub && <div className={cn("mt-2 font-mono text-[11px]", accent ? "text-paper-300/75" : "text-ink-3")}>{sub}</div>}
    </div>
  );
}

function OnboardingRibbon({ onSeed, seeding }) {
  const steps = [
    ["01", "Curate Context Vault", "Store ADRs, API rules, and runbooks to ground every agent.", "/app/vault", "/images/blueprint-knowledge.jpg"],
    ["02", "Launch a Mission", "Compile a sentence of intent into a verifiable charter.", "/app/missions/new", "/images/orchestration-studio.jpg"],
    ["03", "Clone a Blueprint", "Start from community-verified multi-agent playbooks.", "/app/blueprints", "/images/blueprint-distributed.jpg"],
    ["04", "Gate Every Diff", "Run deterministic checks before merging agent output.", "/app/review", "/images/blueprint-security.jpg"],
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sig/35 bg-forest px-6 py-5 text-paper-50 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">Instant Interactive Walkthrough</div>
          <div className="mt-1 font-serif text-2xl">Explore a live executing mission in one click</div>
          <p className="mt-1 text-[13.5px] text-paper-200/80">
            Seeds a full multi-tenant billing mission (8 units across 3 waves, critical path, review verdict, and 3 Context Vault ADRs).
          </p>
        </div>
        <button type="button" onClick={onSeed} disabled={seeding} className="btn-signal shrink-0 px-6">
          {seeding ? <Spinner /> : <Sparkles className="h-4 w-4" />} Load Sample Workspace
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map(([num, title, body, to, img]) => (
          <Link key={title} to={to} className="sheet-interactive group overflow-hidden p-2.5">
            <div className="media-frame aspect-[16/10]">
              <img src={img} alt={title} loading="lazy" />
              <span className="absolute left-3 top-3 rounded-full bg-forest-deep/75 px-2.5 py-0.5 font-mono text-[10px] text-sig-light backdrop-blur-md">
                Step {num}
              </span>
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-[19px] text-ink group-hover:text-sig-deep">{title}</span>
                <ArrowUpRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sig-deep" />
              </div>
              <p className="mt-1 text-[12.5px] leading-5 text-ink-3">{body}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function CommandCenter() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useResource("/stats");
  const [seeding, setSeeding] = useState(false);

  const seedWorkspace = async () => {
    setSeeding(true);
    try {
      const res = await api.post("/stats/seed-demo");
      await reload();
      toast.success("Sample workspace loaded", {
        description: `${res.data.units_created} units & ${res.data.vault_docs_created} vault ADRs ready.`,
        action: {
          label: "Open Mission",
          onClick: () => navigate(`/app/missions/${res.data.mission_id}`),
        },
      });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSeeding(false);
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

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).toUpperCase() + " · Executive Overview"}
        title="Command Center"
        description="Portfolio telemetry across active missions, parallel agent waves, review verdicts, and the Collective."
        actions={
          <div className="flex flex-wrap gap-2.5">
            {!data?.missions && (
              <button type="button" onClick={seedWorkspace} disabled={seeding} className="btn-signal">
                {seeding ? <Spinner /> : <Sparkles className="h-4 w-4" />} Load Sample
              </button>
            )}
            <Link to="/app/blueprints" className="btn-ghost">
              <Layers className="h-4 w-4" /> Blueprints
            </Link>
            <Link to="/app/missions/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New Mission
            </Link>
          </div>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-36" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              accent
              label="Active Missions"
              value={<CountUp value={data?.active_missions || 0} />}
              sub={`${data?.missions || 0} total charters · ${data?.vault_docs || 0} vault docs`}
            />
            <MetricCard
              label="Units in Flight"
              value={<CountUp value={inFlight} />}
              sub={`${units.in_progress || 0} active · ${units.review || 0} in review`}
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

          {!data?.missions && <OnboardingRibbon onSeed={seedWorkspace} seeding={seeding} />}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              {/* Unit Telemetry Tape */}
              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Execution Wave Telemetry</span>
                  <span className="label num">{String(total).padStart(2, "0")} total units</span>
                </div>
                <div className="p-6">
                  <div className="flex min-h-[32px] flex-wrap gap-1">
                    {tape.map((s, i) => (
                      <motion.span
                        key={i}
                        title={s.label}
                        initial={{ opacity: 0, scaleY: 0.4 }}
                        animate={{ opacity: 1, scaleY: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className={cn("h-8 w-3 rounded-full", s.bar, s.id === "in_progress" && "animate-pulse")}
                      />
                    ))}
                    {!total && (
                      <span className="text-sm text-ink-3">
                        No work units yet. Launch a mission or clone a community blueprint to populate live telemetry.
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

              {/* Recent Missions */}
              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Recent Missions</span>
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
                      <Link to="/app/missions/new" className="font-medium text-sig-deep underline underline-offset-4">
                        Create your first mission
                      </Link>
                      .
                    </div>
                  )}
                </div>
              </div>

              {/* Collective Highlights Strip */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Link to="/app/community" className="sheet-interactive group flex items-center gap-4 p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-deep">
                    <img src="/images/fund-boardroom.jpg" alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sig-deep">
                      <MessageSquareHeart className="h-3.5 w-3.5" /> Collective Hub
                    </div>
                    <div className="mt-0.5 font-serif text-lg text-ink">Read &amp; Publish Dispatches</div>
                    <div className="text-[12px] text-ink-3">Discuss agent patterns with fellows</div>
                  </div>
                </Link>
                <Link to="/app/guilds" className="sheet-interactive group flex items-center gap-4 p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-deep">
                    <img src="/images/glass-pavilion.jpg" alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-go">
                      <Users className="h-3.5 w-3.5" /> 6 Active Guilds
                    </div>
                    <div className="mt-0.5 font-serif text-lg text-ink">Join Engineering Circles</div>
                    <div className="text-[12px] text-ink-3">6,455 architects &amp; builders</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Right Rail */}
            <div className="space-y-6">
              <VideoShowcase
                src={SHOWCASE_VIDEOS.architecture.src}
                poster={SHOWCASE_VIDEOS.architecture.poster}
                eyebrow="Platform Film"
                title="Orchestration Architecture"
                duration={SHOWCASE_VIDEOS.architecture.duration}
              />

              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Agent Routing &amp; Verdicts</span>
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
                            transition={{ duration: 0.7 }}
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
                    Gate verdicts appear after your first diff review.
                  </p>
                )}
              </div>

              <div className="sheet overflow-hidden">
                <div className="sheet-head">
                  <span className="label text-ink">Activity Ledger</span>
                  <span className="flex items-center gap-1.5 label text-go">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-go" /> live
                  </span>
                </div>
                <ol className="divide-y divide-line font-mono text-[12px]">
                  {(data?.activity || []).map((e, i) => {
                    const [code, label, sq] = EVENT_STYLE[e.type] || ["EVT", e.type, "bg-ink-3"];
                    return (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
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
                      </motion.li>
                    );
                  })}
                  {!data?.activity?.length && (
                    <li className="px-5 py-5 text-ink-3">Workspace ledger is ready. Actions appear here in real time.</li>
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
