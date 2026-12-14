import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Rocket, Search } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PhaseBadge } from "@/components/common/Badges";
import { ProgressBar } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, PageHeader } from "@/components/common/States";
import { TiltCard } from "@/components/common/Motion";
import { PHASES } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Missions() {
  const { data: missions, loading, error } = useResource("/missions", { initial: [] });
  const [phase, setPhase] = useState("all");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const c = { all: missions.length };
    missions.forEach((m) => (c[m.phase] = (c[m.phase] || 0) + 1));
    return c;
  }, [missions]);

  const shown = missions.filter(
    (m) => (phase === "all" || m.phase === phase) && `${m.title} ${m.intent} ${m.stack.join(" ")}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Missions"
        title="Every outcome your agents are working toward"
        description="A mission holds the intent, the compiled spec and the work graph built from it."
        actions={
          <Link to="/app/missions/new" className="btn-primary">
            <Plus className="h-4 w-4" /> New mission
          </Link>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
          {["all", ...Object.keys(PHASES)].map((p) => (
            <button
              key={p}
              onClick={() => setPhase(p)}
              className={cn("relative whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] transition-colors", phase === p ? "text-fog" : "text-fog-4 hover:text-fog-2")}
            >
              {phase === p && <motion.span layoutId="phase-tab" className="absolute inset-0 rounded-lg bg-white/[0.07]" />}
              <span className="relative">
                {p === "all" ? "All" : PHASES[p].label} <span className="font-mono text-[11px] text-fog-4">{counts[p] || 0}</span>
              </span>
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search missions" className="field pl-9" />
        </label>
      </div>

      {loading && !missions.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-56" />
          ))}
        </div>
      ) : !missions.length ? (
        <EmptyState
          icon={Rocket}
          title="No missions yet"
          body="Describe an outcome in plain language. Archon compiles it into a spec, then into a graph of work your agents can run in parallel."
          action={
            <Link to="/app/missions/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Launch your first mission
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <TiltCard max={4} className="panel panel-hover">
                <Link to={`/app/missions/${m.id}`} className="flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="line-clamp-2 font-semibold leading-6 text-fog">{m.title}</h3>
                    <PhaseBadge phase={m.phase} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-fog-3">{m.description || m.intent}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {m.stack.slice(0, 4).map((s) => (
                      <span key={s} className="chip py-0.5">{s}</span>
                    ))}
                  </div>
                  <div className="mt-auto pt-6">
                    <div className="mb-2 flex justify-between font-mono text-[11px] text-fog-4">
                      <span>
                        {m.progress.done}/{m.progress.total} units
                        {m.progress.running ? ` · ${m.progress.running} running` : ""}
                      </span>
                      <span>{formatTokens(m.progress.est_tokens)} tok</span>
                    </div>
                    <ProgressBar percent={m.progress.percent} />
                    <div className="mt-3 text-[11px] text-fog-4">Updated {timeAgo(m.updated_at)}</div>
                  </div>
                </Link>
              </TiltCard>
            </motion.div>
          ))}
          {!shown.length && <p className="col-span-full py-10 text-center text-sm text-fog-4">No missions match this filter.</p>}
        </div>
      )}
    </div>
  );
}
