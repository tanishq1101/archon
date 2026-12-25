import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { prefetch } from "@/lib/cache";
import { useResource } from "@/hooks/useResource";
import { PHASES } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { PhaseBadge } from "@/components/common/Badges";
import { Pills, SearchField } from "@/components/common/Filters";
import { ListSkeleton } from "@/components/common/Loaders";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, LoadError, PageHeader, Spinner } from "@/components/common/States";

export default function Missions() {
  const { data: missions, loading, error, reload } = useResource("/missions", { initial: [] });
  const [phase, setPhase] = useState("all");
  const [q, setQ] = useState("");
  const [seeding, setSeeding] = useState(false);

  const phases = useMemo(() => {
    const counts = {};
    missions.forEach((m) => (counts[m.phase] = (counts[m.phase] || 0) + 1));
    return [
      { id: "all", label: "All", count: missions.length },
      ...Object.entries(PHASES)
        .filter(([id]) => counts[id])
        .map(([id, p]) => ({ id, label: p.label, count: counts[id] })),
    ];
  }, [missions]);

  const ql = q.trim().toLowerCase();
  const current = phases.some((p) => p.id === phase) ? phase : "all";
  const shown = missions
    .filter((m) => (current === "all" || m.phase === current) && (!ql || `${m.title} ${m.description} ${m.intent} ${m.stack.join(" ")}`.toLowerCase().includes(ql)))
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));

  const seed = async () => {
    setSeeding(true);
    try {
      await api.post("/stats/seed-demo?preset=all");
      await reload();
      toast.success("Sample missions loaded");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Missions"
        actions={
          <Link to="/app/missions/new" className="btn-primary">
            <Plus className="h-4 w-4" /> New mission
          </Link>
        }
      />
      {error && !missions.length ? (
        <LoadError message={error} onRetry={reload} />
      ) : loading && !missions.length ? (
        <ListSkeleton />
      ) : !missions.length ? (
        <EmptyState
          title="No missions yet"
          body="A mission is one goal, its spec and the units that get it done."
          action={
            <>
              <Link to="/app/missions/new" className="btn-primary">
                New mission
              </Link>
              <button type="button" className="btn-ghost" onClick={seed} disabled={seeding}>
                {seeding && <Spinner />} Load sample missions
              </button>
            </>
          }
        />
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Pills items={phases} value={current} onChange={setPhase} ariaLabel="Filter by phase" />
            <SearchField value={q} onChange={setQ} label="Search missions" />
          </div>
          {shown.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
              {shown.map((m) => (
                <li key={m.id}>
                  <Link
                    to={`/app/missions/${m.id}`}
                    onMouseEnter={() => prefetch(`/missions/${m.id}`)}
                    onFocus={() => prefetch(`/missions/${m.id}`)}
                    className="grid gap-x-8 gap-y-3 px-6 py-5 hover:bg-paper-100/60 md:grid-cols-[minmax(0,1fr)_120px_190px_90px] md:items-center"
                  >
                    <span className="min-w-0">
                      <span className="block text-[16.5px] font-semibold leading-snug text-ink">{m.title}</span>
                      <span className="mt-1 line-clamp-1 text-[14px] text-ink-3">{m.description || m.intent}</span>
                    </span>
                    <span>
                      <PhaseBadge phase={m.phase} />
                    </span>
                    {m.progress.total ? (
                      <span className="text-[13.5px] text-ink-3">
                        <Meter percent={m.progress.percent} className="mb-1.5" />
                        {m.progress.done} of {m.progress.total} units done
                      </span>
                    ) : (
                      <span className="text-[13.5px] text-ink-3">No plan yet</span>
                    )}
                    <span className="text-[13.5px] text-ink-3 md:text-right">{timeAgo(m.updated_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-[15px] text-ink-2">
              No mission matches.{" "}
              <button
                type="button"
                className="font-medium text-ink underline underline-offset-4"
                onClick={() => {
                  setQ("");
                  setPhase("all");
                }}
              >
                Show all missions
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}
