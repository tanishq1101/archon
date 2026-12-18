import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, GitFork, Layers, Rocket, Search, Star, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { ErrorNote, PageHeader } from "@/components/common/States";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Blueprints() {
  const navigate = useNavigate();
  const { data: blueprints, setData: setBlueprints, loading, error } = useResource("/community/blueprints", { initial: [] });
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState(null);
  const [cloningId, setCloningId] = useState(null);

  const categories = useMemo(() => ["All", ...new Set(blueprints.map((b) => b.category))], [blueprints]);
  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return blueprints.filter(
      (b) =>
        (cat === "All" || b.category === cat) &&
        (!ql ||
          b.title.toLowerCase().includes(ql) ||
          b.summary.toLowerCase().includes(ql) ||
          b.stack.some((s) => s.toLowerCase().includes(ql))),
    );
  }, [blueprints, cat, q]);

  const toggleStar = async (e, bpId) => {
    e.stopPropagation();
    try {
      const { data } = await api.post(`/community/blueprints/${bpId}/star`);
      setBlueprints((list) => list.map((b) => (b.id === data.id ? data : b)));
      if (preview?.id === data.id) setPreview(data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const cloneBlueprint = async (bp) => {
    setCloningId(bp.id);
    try {
      const { data } = await api.post(`/community/blueprints/${bp.id}/fork`);
      setBlueprints((list) => list.map((b) => (b.id === data.blueprint.id ? data.blueprint : b)));
      toast.success(`Cloned "${bp.title}" into mission composer`);
      navigate("/app/missions/new", { state: { draft: data.mission_draft } });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCloningId(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Collective Playbooks · Shared Templates"
        title="Verified Agent Blueprints"
        description="Production-tested mission intents, constraints, and multi-wave architectures contributed by Archon fellows. Clone any blueprint straight into a new mission."
      />
      <ErrorNote>{error}</ErrorNote>

      <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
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
        <label className="relative md:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by stack or domain…" className="field rounded-full pl-10" />
        </label>
      </div>

      {loading && !blueprints.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton h-80" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((bp, idx) => (
            <motion.div
              key={bp.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.4 }}
              onClick={() => setPreview(bp)}
              className="sheet-interactive group flex cursor-pointer flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-forest-deep">
                <img
                  src={bp.cover}
                  alt={bp.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-transparent to-transparent" />
                <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-deep/75 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sig-light backdrop-blur-md">
                  {bp.category}
                </span>
                <button
                  type="button"
                  onClick={(e) => toggleStar(e, bp.id)}
                  className={cn(
                    "absolute right-3.5 top-3.5 flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] backdrop-blur-md transition-colors",
                    bp.starred ? "bg-sig text-white" : "bg-forest-deep/70 text-paper-100 hover:bg-forest",
                  )}
                >
                  <Star className={cn("h-3 w-3", bp.starred && "fill-current")} /> {bp.stars}
                </button>
                <div className="absolute bottom-3 left-3.5 flex items-center gap-2 font-mono text-[11px] text-paper-100">
                  <span>{bp.waves} waves</span>
                  <span>·</span>
                  <span>{bp.units_count} units</span>
                  <span>·</span>
                  <span>{formatTokens(bp.budget_tokens)} tok</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="title text-[22px] leading-snug text-ink group-hover:text-sig-deep">{bp.title}</h3>
                </div>
                <p className="mt-2 line-clamp-2 text-[13.5px] leading-6 text-ink-3">{bp.summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {bp.stack.map((s) => (
                    <span key={s} className="chip text-[10.5px]">
                      {s}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
                  <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    <CheckCircle2 className="h-3.5 w-3.5 text-go" />
                    {bp.author}
                  </span>
                  <button
                    type="button"
                    disabled={cloningId === bp.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      cloneBlueprint(bp);
                    }}
                    className="btn-primary btn-sm"
                  >
                    <GitFork className="h-3.5 w-3.5" /> Clone ({bp.forks})
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Blueprint Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/65 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
            >
              <div className="relative h-52 overflow-hidden bg-forest-deep">
                <img src={preview.cover} alt={preview.title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/30 to-transparent" />
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-forest-deep/75 text-paper-50 backdrop-blur-md hover:bg-forest"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-6 right-6">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">{preview.category} · By {preview.author}</div>
                  <h2 className="title mt-1 text-[30px] text-paper-50">{preview.title}</h2>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <div>
                  <div className="label mb-1.5">Mission Intent</div>
                  <p className="rounded-xl border border-line bg-paper-100/70 p-4 text-[14px] leading-6 text-ink">{preview.intent}</p>
                </div>
                <div>
                  <div className="label mb-1.5">Governance Constraints</div>
                  <p className="rounded-xl border border-line bg-paper-50 p-4 text-[13.5px] leading-6 text-ink-2">{preview.constraints}</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-line bg-paper-100/60 p-3">
                    <div className="label">Waves</div>
                    <div className="mt-1 font-serif text-2xl text-ink">{preview.waves}</div>
                  </div>
                  <div className="rounded-xl border border-line bg-paper-100/60 p-3">
                    <div className="label">Units</div>
                    <div className="mt-1 font-serif text-2xl text-ink">{preview.units_count}</div>
                  </div>
                  <div className="rounded-xl border border-line bg-paper-100/60 p-3">
                    <div className="label">Token Cap</div>
                    <div className="mt-1 font-serif text-2xl text-ink">{formatTokens(preview.budget_tokens)}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-line bg-paper-100/70 px-6 py-4">
                <button type="button" onClick={(e) => toggleStar(e, preview.id)} className="btn-ghost">
                  <Star className={cn("h-4 w-4", preview.starred && "fill-sig text-sig")} /> {preview.starred ? "Starred" : "Star"} ({preview.stars})
                </button>
                <button type="button" onClick={() => cloneBlueprint(preview)} className="btn-signal">
                  <Rocket className="h-4 w-4" /> Clone into New Mission
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
