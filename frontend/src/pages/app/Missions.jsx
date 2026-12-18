import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Layers, Plus, Rocket, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { PhaseBadge } from "@/components/common/Badges";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { EDITORIAL_GALLERY, PHASES } from "@/lib/constants";
import { formatTokens, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Missions() {
  const navigate = useNavigate();
  const { data: missions, loading, error, reload } = useResource("/missions", { initial: [] });
  const [phase, setPhase] = useState("all");
  const [sort, setSort] = useState("recent");
  const [q, setQ] = useState("");
  const [seeding, setSeeding] = useState(false);

  const seedSample = async () => {
    setSeeding(true);
    try {
      const res = await api.post("/stats/seed-demo");
      await reload();
      toast.success("Sample mission created");
      navigate(`/app/missions/${res.data.mission_id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  const counts = useMemo(() => {
    const c = { all: missions.length };
    missions.forEach((m) => (c[m.phase] = (c[m.phase] || 0) + 1));
    return c;
  }, [missions]);

  const shown = useMemo(() => {
    const filtered = missions.filter(
      (m) => (phase === "all" || m.phase === phase) && `${m.title} ${m.intent} ${m.stack.join(" ")}`.toLowerCase().includes(q.toLowerCase()),
    );
    return [...filtered].sort((a, b) => {
      if (sort === "progress") return (b.progress?.percent || 0) - (a.progress?.percent || 0);
      if (sort === "tokens") return (b.progress?.est_tokens || 0) - (a.progress?.est_tokens || 0);
      return String(b.updated_at || "").localeCompare(String(a.updated_at || ""));
    });
  }, [missions, phase, q, sort]);

  return (
    <div>
      <PageHeader
        eyebrow={`Mission Portfolio · ${String(missions.length).padStart(2, "0")} charters`}
        title="Missions"
        description="Each mission encapsulates one engineering outcome, its compiled specification charter, and the parallel work graph your agents execute."
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Link to="/app/blueprints" className="btn-ghost">
              <Layers className="h-4 w-4" /> Clone Blueprint
            </Link>
            <Link to="/app/missions/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New Mission
            </Link>
          </div>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {["all", ...Object.keys(PHASES)].map((p) => (
            <button
              key={p}
              onClick={() => setPhase(p)}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-all",
                phase === p
                  ? "bg-forest text-paper-50 shadow-sm"
                  : "border border-line-strong bg-paper-50 text-ink-3 hover:border-ink/40 hover:text-ink",
              )}
            >
              {p === "all" ? "All" : PHASES[p].label}
              <span className={cn("num font-mono text-[11px]", phase === p ? "text-sig-light" : "text-ink-4")}>{counts[p] || 0}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort missions" className="field w-auto rounded-full py-2 text-[12.5px]">
            <option value="recent">Recently Updated</option>
            <option value="progress">Highest Progress</option>
            <option value="tokens">Largest Token Scope</option>
          </select>
          <label className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search missions…" className="field rounded-full pl-10" />
          </label>
        </div>
      </div>

      {loading && !missions.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-48" />
          ))}
        </div>
      ) : !missions.length ? (
        <EmptyState
          icon={Rocket}
          image="/images/hero-atrium.jpg"
          title="No missions launched yet"
          body="Describe an outcome in plain language, clone a verified blueprint from the Collective, or load a full sample mission to explore Archon immediately."
          action={
            <div className="flex flex-wrap gap-3">
              <Link to="/app/missions/new" className="btn-primary">
                <Plus className="h-4 w-4" /> Launch Your First Mission
              </Link>
              <button type="button" onClick={seedSample} disabled={seeding} className="btn-signal">
                {seeding ? <Spinner /> : <Sparkles className="h-4 w-4" />} Load Sample Mission
              </button>
              <Link to="/app/blueprints" className="btn-ghost">
                <Layers className="h-4 w-4" /> Browse Blueprints
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {shown.map((m, i) => {
            const cover = EDITORIAL_GALLERY[i % EDITORIAL_GALLERY.length].src;
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link to={`/app/missions/${m.id}`} className="sheet-interactive group flex h-full flex-col overflow-hidden">
                  <div className="relative h-36 overflow-hidden bg-forest-deep">
                    <img src={cover} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/25 to-transparent" />
                    <div className="absolute left-4 top-3.5 flex items-center gap-2">
                      <span className="rounded-full bg-forest-deep/75 px-2.5 py-0.5 font-mono text-[10px] text-sig-light backdrop-blur-md">
                        M-{String(missions.length - missions.indexOf(m)).padStart(3, "0")}
                      </span>
                      <PhaseBadge phase={m.phase} />
                    </div>
                    <span className="absolute bottom-3 right-4 font-mono text-[10.5px] text-paper-200/85">
                      Updated {timeAgo(m.updated_at)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="title text-[24px] leading-snug text-ink group-hover:text-sig-deep">{m.title}</h3>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sig-deep" />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13.5px] leading-6 text-ink-3">{m.description || m.intent}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                      {m.stack.slice(0, 5).map((s) => (
                        <span key={s} className="chip text-[10.5px]">
                          {s}
                        </span>
                      ))}
                      <span className="ml-auto font-mono text-[10.5px] text-ink-4">{formatTokens(m.progress.est_tokens)} tok</span>
                    </div>

                    <div className="mt-auto border-t border-line pt-4">
                      <div className="mb-1.5 flex justify-between font-mono text-[11px] text-ink-3">
                        <span className="num">
                          {m.progress.done}/{m.progress.total} units verified
                        </span>
                        {m.progress.running ? (
                          <span className="text-sig-deep">{m.progress.running} active</span>
                        ) : (
                          <span className="num">{m.progress.percent}%</span>
                        )}
                      </div>
                      <Meter percent={m.progress.percent} cells={16} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
          {!shown.length && (
            <div className="sheet col-span-full py-12 text-center font-mono text-xs text-ink-3">
              No missions match this filter.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
