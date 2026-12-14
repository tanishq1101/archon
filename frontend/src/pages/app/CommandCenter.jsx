import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { CountUp, Meter } from "@/components/common/Numbers";
import { PhaseBadge } from "@/components/common/Badges";
import { ErrorNote, PageHeader } from "@/components/common/States";
import { AGENTS, STATUSES } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

// Event code, label, square colour.
const EVENT_STYLE = {
  "mission.created": ["MSN", "Mission created", "bg-ink"],
  "mission.specced": ["SPC", "Spec compiled", "bg-ink"],
  "mission.planned": ["GRF", "Work graph planned", "bg-ink"],
  "mission.deleted": ["DEL", "Mission deleted", "bg-ink-4"],
  "unit.in_progress": ["RUN", "Unit started", "bg-sig"],
  "unit.review": ["REV", "Sent to review", "bg-caution"],
  "unit.done": ["MRG", "Unit merged", "bg-go"],
  "unit.todo": ["QUE", "Unit re-queued", "bg-ink-4"],
  "unit.created": ["ADD", "Unit added", "bg-ink"],
  "review.pass": ["PAS", "Review passed", "bg-go"],
  "review.needs_changes": ["CHG", "Changes requested", "bg-caution"],
  "review.fail": ["FAL", "Review failed", "bg-stop"],
  "vault.added": ["VLT", "Vault doc added", "bg-ink"],
  "vault.asked": ["ASK", "Vault queried", "bg-ink-3"],
  "vault.compiled": ["AGT", "AGENTS.md compiled", "bg-sig"],
};

function Cell({ label, value, sub, children, className }) {
  return (
    <div className={cn("flex min-w-0 flex-col justify-between border-line p-4 sm:p-5", className)}>
      <span className="label">{label}</span>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2 sm:mt-5">
        <div className="display text-[44px] text-ink sm:text-[64px]">{value}</div>
        {children}
      </div>
      {sub && <div className="mt-2 font-mono text-[11px] text-ink-3">{sub}</div>}
    </div>
  );
}

function Checklist() {
  const steps = [
    ["Add team context", "Conventions, ADRs and runbooks ground every spec.", "/app/vault"],
    ["Launch a mission", "Describe the outcome in one sentence; Archon compiles the spec.", "/app/missions/new"],
    ["Plan the work graph", "Split the spec into agent-sized units with checks.", "/app/missions"],
    ["Gate the merge", "Paste an agent's diff and get a criterion-level verdict.", "/app/review"],
  ];
  return (
    <div className="sheet">
      <div className="sheet-head">
        <span className="label text-ink">Startup checklist</span>
        <span className="label">about ten minutes</span>
      </div>
      {steps.map(([title, body, to], i) => (
        <Link key={title} to={to} className="group grid grid-cols-[48px_1fr_auto] items-center border-b border-line last:border-b-0 hover:bg-paper">
          <span className="grid h-full place-items-center border-r border-line font-mono text-[12px] text-ink-3 group-hover:text-sig">0{i + 1}</span>
          <span className="px-4 py-3">
            <span className="block text-[15px] font-semibold text-ink">{title}</span>
            <span className="block text-[13px] text-ink-3">{body}</span>
          </span>
          <ArrowRight className="mr-4 h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </Link>
      ))}
    </div>
  );
}

export default function CommandCenter() {
  const { data, loading, error } = useResource("/stats");

  const units = data?.units || {};
  const total = data?.units_total || 0;
  const merged = units.done || 0;
  const inFlight = (units.in_progress || 0) + (units.review || 0);
  const pct = total ? Math.round((merged / total) * 100) : 0;
  const reviews = data?.reviews || {};
  const reviewTotal = (reviews.PASS || 0) + (reviews["NEEDS CHANGES"] || 0) + (reviews.FAIL || 0);
  const tape = STATUSES.flatMap((s) => Array.from({ length: units[s.id] || 0 }, () => s));

  return (
    <div>
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).toUpperCase() + " · Workspace"}
        title="Command center"
        description="Every mission, unit and verdict in this workspace."
        actions={
          <Link to="/app/missions/new" className="btn-primary">
            <Plus className="h-4 w-4" /> New mission
          </Link>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      {loading && !data ? (
        <div className="skeleton h-[170px]" />
      ) : (
        <>
          <div className="sheet grid grid-cols-2 xl:grid-cols-4">
            <Cell label="Active missions" value={<CountUp value={data?.active_missions || 0} />} sub={`${data?.missions || 0} total`} className="border-b border-r xl:border-b-0" />
            <Cell label="Units in flight" value={<CountUp value={inFlight} />} sub={`${units.in_progress || 0} running · ${units.review || 0} in review`} className="border-b xl:border-b-0 xl:border-r" />
            <Cell label="Merged" value={<CountUp value={merged} />} sub={`${pct}% of ${total} units`} className="border-r">
              <Meter percent={pct} cells={10} className="mb-3 w-24" />
            </Cell>
            <Cell
              label="Tokens merged"
              value={<CountUp value={data?.tokens?.done || 0} format={(v) => formatTokens(Math.round(v))} />}
              sub={`of ${formatTokens(data?.tokens?.estimated || 0)} estimated`}
            />
          </div>

          {!data?.missions && (
            <div className="mt-6">
              <Checklist />
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <div className="sheet">
                <div className="sheet-head">
                  <span className="label text-ink">Unit tape</span>
                  <span className="label num">{String(total).padStart(2, "0")} units</span>
                </div>
                <div className="p-5">
                  <div className="flex min-h-[28px] flex-wrap gap-[3px]">
                    {tape.map((s, i) => (
                      <motion.span
                        key={i}
                        title={s.label}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.025 }}
                        className={cn("h-7 w-3", s.bar, s.id === "in_progress" && "animate-pulse")}
                      />
                    ))}
                    {!total && <span className="font-mono text-[12px] text-ink-4">No units yet. Plan a mission to fill the tape.</span>}
                  </div>
                  <div className="mt-4 grid grid-cols-2 border-t border-line md:grid-cols-4">
                    {STATUSES.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 pt-3 text-[13px]">
                        <span className={cn("h-2.5 w-2.5", s.bar)} />
                        <span className="text-ink-2">{s.label}</span>
                        <span className="num ml-auto pr-4 font-mono text-ink">{units[s.id] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="sheet">
                <div className="sheet-head">
                  <span className="label text-ink">Recent missions</span>
                  <Link to="/app/missions" className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-ink-2 hover:text-ink">
                    All <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                {(data?.recent_missions || []).map((m) => (
                  <Link key={m.id} to={`/app/missions/${m.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line px-5 py-3.5 last:border-b-0 hover:bg-paper sm:grid-cols-[1fr_auto_140px]">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold text-ink group-hover:underline group-hover:decoration-sig group-hover:decoration-2 group-hover:underline-offset-4">{m.title}</div>
                      <div className="mt-0.5 truncate text-[12.5px] text-ink-3">{m.description || m.intent}</div>
                    </div>
                    <PhaseBadge phase={m.phase} />
                    <div className="hidden sm:block">
                      <div className="mb-1 flex justify-between font-mono text-[10.5px] text-ink-3">
                        <span className="num">
                          {m.progress.done}/{m.progress.total}
                        </span>
                        <span className="num">{m.progress.percent}%</span>
                      </div>
                      <Meter percent={m.progress.percent} cells={14} />
                    </div>
                  </Link>
                ))}
                {!data?.recent_missions?.length && <p className="px-5 py-6 text-sm text-ink-3">No missions yet.</p>}
              </div>
            </div>

            <div className="space-y-6">
              <div className="sheet">
                <div className="sheet-head">
                  <span className="label text-ink">Agent routing</span>
                  <span className="label">units</span>
                </div>
                <div className="space-y-3 p-5">
                  {Object.entries(AGENTS).map(([id, a]) => {
                    const v = data?.agents?.[id] || 0;
                    return (
                      <div key={id} className="grid grid-cols-[96px_1fr_28px] items-center gap-3">
                        <span className="text-[13px] text-ink-2">{a.label}</span>
                        <div className="h-3 bg-paper-200">
                          <motion.div className="h-full bg-ink" initial={{ width: 0 }} animate={{ width: total ? `${(v / total) * 100}%` : 0 }} transition={{ duration: 0.7 }} />
                        </div>
                        <span className="num text-right font-mono text-[12px] text-ink">{v}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 border-t border-ink">
                  {[
                    ["PASS", "Pass", "border-go"],
                    ["NEEDS CHANGES", "Changes", "border-caution"],
                    ["FAIL", "Fail", "border-stop"],
                  ].map(([k, label, cls], i) => (
                    <div key={k} className={cn("border-t-4 px-4 py-3", cls, i < 2 && "border-r border-r-line")}>
                      <div className="display text-[36px] text-ink">{reviews[k] || 0}</div>
                      <div className="label mt-1">{label}</div>
                    </div>
                  ))}
                </div>
                {!reviewTotal && <p className="border-t border-line px-5 py-2.5 font-mono text-[11px] text-ink-3">Verdicts appear after your first review.</p>}
              </div>

              <div className="sheet">
                <div className="sheet-head">
                  <span className="label text-ink">Activity log</span>
                  <span className="flex items-center gap-1.5 label">
                    <span className="h-1.5 w-1.5 animate-pulse bg-sig" /> live
                  </span>
                </div>
                <ol className="font-mono text-[12px]">
                  {(data?.activity || []).map((e, i) => {
                    const [code, label, sq] = EVENT_STYLE[e.type] || ["EVT", e.type, "bg-ink-3"];
                    return (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        className="grid grid-cols-[44px_1fr_auto] gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
                      >
                        <span className="flex items-center gap-1.5 text-[10.5px] text-ink-2">
                          <span className={cn("h-2 w-2 shrink-0", sq)} />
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
                  {!data?.activity?.length && <li className="px-4 py-4 text-ink-3">Nothing yet. Actions you take show up here.</li>}
                </ol>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
