import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  CircleCheck,
  Coins,
  GitPullRequestArrow,
  Network,
  Plus,
  Rocket,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useResource } from "@/hooks/useResource";
import { CountUp, ProgressBar, Ring } from "@/components/common/Numbers";
import { PhaseBadge } from "@/components/common/Badges";
import { ErrorNote, PageHeader } from "@/components/common/States";
import { AGENTS, STATUSES } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const EVENT_STYLE = {
  "mission.created": ["Mission created", Rocket, "text-fog-2"],
  "mission.specced": ["Spec compiled", Zap, "text-signal"],
  "mission.planned": ["Work graph planned", Network, "text-amber"],
  "mission.deleted": ["Mission deleted", Rocket, "text-fog-4"],
  "unit.in_progress": ["Unit started", Activity, "text-signal"],
  "unit.review": ["Sent to review", GitPullRequestArrow, "text-amber"],
  "unit.done": ["Unit merged", CircleCheck, "text-ion"],
  "unit.todo": ["Unit re-queued", Activity, "text-fog-3"],
  "unit.created": ["Unit added", Plus, "text-fog-2"],
  "review.pass": ["Review passed", ShieldCheck, "text-ion"],
  "review.needs_changes": ["Changes requested", ShieldCheck, "text-amber"],
  "review.fail": ["Review failed", ShieldCheck, "text-ember"],
  "vault.added": ["Vault doc added", BookOpenCheck, "text-fog-2"],
  "vault.asked": ["Vault queried", BookOpenCheck, "text-fog-3"],
  "vault.compiled": ["AGENTS.md compiled", BookOpenCheck, "text-ember-soft"],
};

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Stat({ label, value, sub, icon: Icon, children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="panel panel-hover relative overflow-hidden p-5"
    >
      <div className="flex items-start justify-between">
        <span className="label">{label}</span>
        <Icon className="h-4 w-4 text-fog-4" />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="text-3xl font-semibold tracking-tight text-fog">{value}</div>
          {sub && <div className="mt-1 text-xs text-fog-4">{sub}</div>}
        </div>
        {children}
      </div>
    </motion.div>
  );
}

function Onboarding() {
  const steps = [
    ["Add team context", "Conventions, ADRs and runbooks ground every spec.", "/app/vault", BookOpenCheck],
    ["Launch a mission", "Describe the outcome; Archon compiles the spec.", "/app/missions/new", Rocket],
    ["Plan the work graph", "Split the spec into agent-sized units with checks.", "/app/missions", Network],
    ["Gate the merge", "Paste an agent's diff and get a criteria-level verdict.", "/app/review", ShieldCheck],
  ];
  return (
    <div className="panel relative overflow-hidden p-6 md:p-8">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-ember/15 blur-[90px]" />
      <div className="relative">
        <div className="label mb-2">Get started</div>
        <h2 className="text-xl font-semibold text-fog">Your first loop takes about ten minutes.</h2>
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          {steps.map(([title, body, to, Icon], i) => (
            <Link key={title} to={to} className="group rounded-xl border border-white/[0.07] bg-ink-950/50 p-4 transition-colors hover:border-ember/40">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-fog-4">0{i + 1}</span>
                <Icon className="h-4 w-4 text-fog-4 transition-colors group-hover:text-ember-soft" />
              </div>
              <div className="mt-4 text-sm font-medium text-fog">{title}</div>
              <p className="mt-1 text-xs leading-5 text-fog-3">{body}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CommandCenter() {
  const { user } = useAuth();
  const { data, loading, error } = useResource("/stats");

  const units = data?.units || {};
  const total = data?.units_total || 0;
  const merged = units.done || 0;
  const inFlight = (units.in_progress || 0) + (units.review || 0);
  const pct = total ? Math.round((merged / total) * 100) : 0;
  const reviews = data?.reviews || {};
  const reviewTotal = (reviews.PASS || 0) + (reviews["NEEDS CHANGES"] || 0) + (reviews.FAIL || 0);

  return (
    <div>
      <PageHeader
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        title={`${greeting()}, ${user?.name?.split(" ")[0] || "operator"}.`}
        description="Every mission, unit and verdict across your workspace."
        actions={
          <Link to="/app/missions/new" className="btn-primary">
            <Plus className="h-4 w-4" /> New mission
          </Link>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[124px]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Active missions" icon={Rocket} value={<CountUp value={data?.active_missions || 0} />} sub={`${data?.missions || 0} total`} />
            <Stat label="Units in flight" icon={Activity} value={<CountUp value={inFlight} />} sub={`${units.in_progress || 0} running · ${units.review || 0} in review`} delay={0.05} />
            <Stat label="Merged" icon={CircleCheck} value={<CountUp value={merged} />} sub={`of ${total} units`} delay={0.1}>
              <div className="relative">
                <Ring percent={pct} />
                <span className="absolute inset-0 grid place-items-center font-mono text-[11px] text-fog-2">{pct}%</span>
              </div>
            </Stat>
            <Stat
              label="Token budget"
              icon={Coins}
              value={<CountUp value={data?.tokens?.done || 0} format={(v) => formatTokens(Math.round(v))} />}
              sub={`merged of ${formatTokens(data?.tokens?.estimated || 0)} estimated`}
              delay={0.15}
            />
          </div>

          {!data?.missions && (
            <div className="mt-6">
              <Onboarding />
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <div className="panel p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-fog">Pipeline</h2>
                  <span className="label">{total} units</span>
                </div>
                <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-white/[0.04]">
                  {STATUSES.map((s) => {
                    const v = units[s.id] || 0;
                    return total && v ? (
                      <motion.div
                        key={s.id}
                        className={cn("h-full", s.dot.split(" ")[0])}
                        initial={{ width: 0 }}
                        animate={{ width: `${(v / total) * 100}%` }}
                        transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
                        title={`${s.label}: ${v}`}
                      />
                    ) : null;
                  })}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {STATUSES.map((s) => (
                    <div key={s.id} className="flex items-center gap-2 text-sm">
                      <span className={cn("h-2 w-2 rounded-full", s.dot)} />
                      <span className="text-fog-3">{s.label}</span>
                      <span className="ml-auto font-mono text-fog">{units[s.id] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-fog">Recent missions</h2>
                  <Link to="/app/missions" className="flex items-center gap-1 text-xs text-fog-3 hover:text-fog">
                    All missions <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="mt-4 divide-y divide-white/[0.05]">
                  {(data?.recent_missions || []).map((m) => (
                    <Link key={m.id} to={`/app/missions/${m.id}`} className="group flex items-center gap-4 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-fog group-hover:text-ember-soft">{m.title}</span>
                          <PhaseBadge phase={m.phase} />
                        </div>
                        <div className="mt-1 truncate text-xs text-fog-4">{m.description || m.intent}</div>
                      </div>
                      <div className="hidden w-36 sm:block">
                        <div className="mb-1 flex justify-between font-mono text-[10px] text-fog-4">
                          <span>{m.progress.done}/{m.progress.total}</span>
                          <span>{m.progress.percent}%</span>
                        </div>
                        <ProgressBar percent={m.progress.percent} />
                      </div>
                    </Link>
                  ))}
                  {!data?.recent_missions?.length && <p className="py-6 text-center text-sm text-fog-4">No missions yet.</p>}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="panel p-6">
                <h2 className="font-semibold text-fog">Agent routing</h2>
                <div className="mt-4 space-y-3">
                  {Object.entries(AGENTS).map(([id, a]) => {
                    const v = data?.agents?.[id] || 0;
                    return (
                      <div key={id}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-fog-2">{a.label}</span>
                          <span className="font-mono text-fog-3">{v}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                          <motion.div className="h-full rounded-full bg-fog-3" initial={{ width: 0 }} animate={{ width: total ? `${(v / total) * 100}%` : 0 }} transition={{ duration: 0.9 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/[0.05] pt-4 text-center">
                  {[
                    ["PASS", "text-ion"],
                    ["NEEDS CHANGES", "text-amber"],
                    ["FAIL", "text-ember"],
                  ].map(([k, cls]) => (
                    <div key={k}>
                      <div className={cn("text-xl font-semibold", cls)}>{reviews[k] || 0}</div>
                      <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-wider text-fog-4">{k === "NEEDS CHANGES" ? "Changes" : k}</div>
                    </div>
                  ))}
                </div>
                {!reviewTotal && <p className="mt-3 text-center text-xs text-fog-4">Verdicts appear after your first review.</p>}
              </div>

              <div className="panel p-6">
                <h2 className="font-semibold text-fog">Activity</h2>
                <ol className="relative mt-5 space-y-4 before:absolute before:bottom-1 before:left-[11px] before:top-1 before:w-px before:bg-white/[0.06]">
                  {(data?.activity || []).map((e, i) => {
                    const [label, Icon, cls] = EVENT_STYLE[e.type] || [e.type, Activity, "text-fog-3"];
                    return (
                      <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="relative flex gap-3">
                        <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-850">
                          <Icon className={cn("h-3 w-3", cls)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-2 text-xs">
                            <span className={cn("font-medium", cls)}>{label}</span>
                            <span className="shrink-0 text-fog-4">{timeAgo(e.at)}</span>
                          </div>
                          <div className="truncate text-xs text-fog-3">{e.text}</div>
                        </div>
                      </motion.li>
                    );
                  })}
                  {!data?.activity?.length && <li className="pl-9 text-xs text-fog-4">Nothing yet. Actions you take show up here.</li>}
                </ol>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
