import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Plus, Rocket, Search } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { PhaseBadge } from "@/components/common/Badges";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, PageHeader } from "@/components/common/States";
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
        eyebrow={`Register · ${String(missions.length).padStart(2, "0")} missions`}
        title="Missions"
        description="Each mission holds one outcome, the spec compiled from it, and the work graph your agents run."
        actions={
          <Link to="/app/missions/new" className="btn-primary">
            <Plus className="h-4 w-4" /> New mission
          </Link>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-stretch md:justify-between">
        <div className="flex overflow-x-auto border border-ink">
          {["all", ...Object.keys(PHASES)].map((p, i) => (
            <button
              key={p}
              onClick={() => setPhase(p)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap px-3.5 py-2 font-mono text-[11.5px] uppercase tracking-wider transition-colors",
                i > 0 && "border-l border-ink",
                phase === p ? "bg-ink text-paper-50" : "text-ink-2 hover:bg-paper-200",
              )}
            >
              {p === "all" ? "All" : PHASES[p].label}
              <span className={cn("num", phase === p ? "text-sig" : "text-ink-4")}>{counts[p] || 0}</span>
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search missions" className="field h-full pl-9" />
        </label>
      </div>

      {loading && !missions.length ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24" />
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
        <div className="sheet">
          <div className="hidden grid-cols-[64px_minmax(0,1fr)_120px_200px_110px] border-b border-ink bg-paper-100 px-0 py-2 lg:grid">
            {["No.", "Mission", "Phase", "Progress", "Updated"].map((h, i) => (
              <span key={h} className={cn("label", i === 0 ? "pl-4" : "", i === 4 && "pr-4 text-right")}>
                {h}
              </span>
            ))}
          </div>
          {shown.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <Link
                to={`/app/missions/${m.id}`}
                className="group grid grid-cols-[48px_minmax(0,1fr)] border-b border-line last:border-b-0 hover:bg-paper lg:grid-cols-[64px_minmax(0,1fr)_120px_200px_110px] lg:items-center"
              >
                <span className="flex h-full items-start border-r border-line pl-3 pt-4 font-mono text-[12px] text-ink-3 group-hover:text-sig lg:items-center lg:pl-4 lg:pt-0">
                  {String(missions.length - missions.indexOf(m)).padStart(3, "0")}
                </span>
                <div className="min-w-0 px-4 py-4">
                  <div className="flex items-start gap-2">
                    <h3 className="truncate text-[16px] font-semibold text-ink">{m.title}</h3>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-4 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[13px] text-ink-3">{m.description || m.intent}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {m.stack.slice(0, 5).map((s) => (
                      <span key={s} className="border border-line px-1.5 font-mono text-[10.5px] text-ink-2">
                        {s}
                      </span>
                    ))}
                    <span className="ml-1 font-mono text-[10.5px] text-ink-4">{formatTokens(m.progress.est_tokens)} tok est.</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3 lg:hidden">
                    <PhaseBadge phase={m.phase} />
                    <Meter percent={m.progress.percent} cells={12} className="w-28" />
                    <span className="font-mono text-[11px] text-ink-3">{timeAgo(m.updated_at)}</span>
                  </div>
                </div>
                <div className="hidden lg:block">
                  <PhaseBadge phase={m.phase} />
                </div>
                <div className="hidden pr-6 lg:block">
                  <div className="mb-1.5 flex justify-between font-mono text-[10.5px] text-ink-3">
                    <span className="num">
                      {m.progress.done}/{m.progress.total} merged
                    </span>
                    {m.progress.running ? <span className="text-sig-deep">{m.progress.running} running</span> : <span className="num">{m.progress.percent}%</span>}
                  </div>
                  <Meter percent={m.progress.percent} cells={16} />
                </div>
                <span className="hidden pr-4 text-right font-mono text-[11px] text-ink-3 lg:block">{timeAgo(m.updated_at)}</span>
              </Link>
            </motion.div>
          ))}
          {!shown.length && <p className="px-5 py-10 text-center font-mono text-[12px] text-ink-3">No missions match this filter.</p>}
        </div>
      )}
    </div>
  );
}
