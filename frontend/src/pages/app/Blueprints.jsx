import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, GitFork, Plus, Search, Sparkles, Star, X } from "lucide-react";
import { toast } from "sonner";
import { useModal } from "@/hooks/useModal";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { CardGridSkeleton } from "@/components/common/Loaders";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { BLUEPRINT_CATEGORIES } from "@/lib/constants";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const COVER_OPTIONS = [
  "/images/blueprint-distributed.jpg",
  "/images/blueprint-ledger.jpg",
  "/images/blueprint-security.jpg",
  "/images/blueprint-knowledge.jpg",
  "/images/blueprint-swarm.jpg",
  "/images/compute-sanctuary.jpg",
  "/images/eng-workspace-terminal.jpg",
  "/images/eng-server-racks.jpg",
  "/images/eng-whiteboard-review.jpg",
  "/images/fund-boardroom.jpg",
  "/images/study-vault-corridor.jpg",
  "/images/study-node-display.jpg",
];

function PublishModal({ open, onClose, onCreated }) {
  useModal(open, onClose);
  const [form, setForm] = useState({
    title: "",
    category: "Distributed Systems",
    summary: "",
    intent: "",
    constraints: "",
    stackText: "TypeScript, FastAPI, PostgreSQL",
    autonomy: "supervised",
    waves: 3,
    units_count: 8,
    cover: COVER_OPTIONS[0],
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  const set = (k) => (e) => {
    setErr(null);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const { data } = await api.post("/community/blueprints", {
        title: form.title,
        category: form.category,
        summary: form.summary,
        intent: form.intent,
        constraints: form.constraints,
        stack: form.stackText.split(",").map((s) => s.trim()).filter(Boolean),
        autonomy: form.autonomy,
        waves: Number(form.waves) || 3,
        units_count: Number(form.units_count) || 8,
        cover: form.cover,
      });
      toast.success("Blueprint published to the library");
      onCreated(data);
      onClose();
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/65 p-4 backdrop-blur-sm"
        >
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            <div className="flex items-center justify-between bg-forest px-6 py-4 text-paper-50">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">Share Template</div>
                <h2 className="font-serif text-xl">Publish Agent Blueprint</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close publish dialog" className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <ErrorNote>{err}</ErrorNote>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="label mb-1.5 block">Blueprint Title</span>
                  <input required minLength={4} value={form.title} onChange={set("title")} placeholder="Multi-Region Webhook Relay" className="field" />
                </label>
                <label className="block">
                  <span className="label mb-1.5 block">Category</span>
                  <select value={form.category} onChange={set("category")} className="field">
                    {BLUEPRINT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="label mb-1.5 block">Summary</span>
                <input required minLength={10} value={form.summary} onChange={set("summary")} placeholder="Short summary explaining what this template builds and verifies." className="field" />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Mission Intent Prompt</span>
                <textarea required minLength={10} rows={3} value={form.intent} onChange={set("intent")} placeholder="Exact engineering requirements cloned into New Mission…" className="field leading-6" />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="label mb-1.5 block">Stack (comma separated)</span>
                  <input value={form.stackText} onChange={set("stackText")} className="field font-mono text-[12.5px]" />
                </label>
                <label className="block">
                  <span className="label mb-1.5 block">Guardrails &amp; Constraints</span>
                  <input value={form.constraints} onChange={set("constraints")} placeholder="Zero downtime, tenant isolation, strict types…" className="field" />
                </label>
              </div>
              <div>
                <span className="label mb-2 block">Cover Image</span>
                <div className="grid grid-cols-6 gap-2">
                  {COVER_OPTIONS.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, cover: src }))}
                      className={cn(
                        "aspect-[4/3] overflow-hidden rounded-lg border-2",
                        form.cover === src ? "border-sig" : "border-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? <Spinner /> : <Plus className="h-4 w-4" />} Publish Blueprint
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Blueprints() {
  const navigate = useNavigate();
  const { data: blueprints, setData: setBlueprints, loading, error } = useResource("/community/blueprints", { initial: [] });
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState("stars");
  const [params] = useSearchParams();
  const [q, setQ] = useState(() => params.get("q") || "");
  useEffect(() => {
    if (params.get("q")) setQ(params.get("q"));
  }, [params]);
  const [preview, setPreview] = useState(null);
  useModal(Boolean(preview), () => setPreview(null));
  const [publishOpen, setPublishOpen] = useState(false);
  const [cloningId, setCloningId] = useState(null);
  const [launchingId, setLaunchingId] = useState(null);

  const categories = useMemo(() => ["All", ...new Set(blueprints.map((b) => b.category))], [blueprints]);
  const visible = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = blueprints.filter(
      (b) =>
        (cat === "All" || b.category === cat) &&
        (!ql ||
          b.title.toLowerCase().includes(ql) ||
          b.summary.toLowerCase().includes(ql) ||
          b.stack.some((s) => s.toLowerCase().includes(ql))),
    );
    return [...filtered].sort((a, b) => {
      if (sort === "forks") return (b.forks || 0) - (a.forks || 0);
      if (sort === "units") return (a.units_count || 0) - (b.units_count || 0);
      return (b.stars || 0) - (a.stars || 0);
    });
  }, [blueprints, cat, q, sort]);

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

  const instantLaunch = async (bp) => {
    setLaunchingId(bp.id);
    try {
      const { data: forked } = await api.post(`/community/blueprints/${bp.id}/fork`);
      setBlueprints((list) => list.map((b) => (b.id === forked.blueprint.id ? forked.blueprint : b)));
      const { data: mission } = await api.post("/missions", forked.mission_draft);
      toast.success(`Launched "${bp.title}" — compiling specification…`);
      navigate(`/app/missions/${mission.id}?compile=1`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLaunchingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Agent Blueprints"
        description="Ready-to-use mission templates with specs, file boundaries, and multi-wave work graphs. Clone any blueprint into the editor or launch and compile it right away."
        actions={
          <button type="button" onClick={() => setPublishOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Publish Blueprint
          </button>
        }
      />
      <ErrorNote>{error}</ErrorNote>

      <div className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
        <div className="flex flex-wrap items-center gap-2.5">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort blueprints" className="field w-auto rounded-full py-2 text-[12.5px]">
            <option value="stars">Most Starred</option>
            <option value="forks">Most Cloned</option>
            <option value="units">Fewest Units</option>
          </select>
          <label className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by stack or domain…" className="field rounded-full pl-10" />
          </label>
        </div>
      </div>

      {loading && !blueprints.length ? (
        <CardGridSkeleton count={6} cols="md:grid-cols-2 xl:grid-cols-3" />
      ) : !visible.length ? (
        <div className="sheet py-14 text-center">
          <p className="font-serif text-2xl text-ink">No blueprints match this filter</p>
          <p className="mt-2 text-sm text-ink-3">Clear your search or publish a new blueprint to the library.</p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCat("All");
                setQ("");
              }}
              className="btn-ghost btn-sm"
            >
              Reset Filters
            </button>
            <button type="button" onClick={() => setPublishOpen(true)} className="btn-primary btn-sm">
              Publish Blueprint
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
                {bp.sample && (
                  <span className="absolute left-3.5 top-11 rounded-full bg-paper-50/90 px-2.5 py-0.5 font-mono text-[10px] text-ink-2">
                    Sample
                  </span>
                )}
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
                  aria-label="Close blueprint preview"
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
                  <div className="label mb-1.5">Guardrails &amp; Constraints</div>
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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
                <button type="button" onClick={(e) => toggleStar(e, preview.id)} className="btn-ghost btn-sm">
                  <Star className={cn("h-4 w-4", preview.starred && "fill-sig text-sig")} /> {preview.starred ? "Starred" : "Star"} ({preview.stars})
                </button>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => cloneBlueprint(preview)} disabled={cloningId === preview.id} className="btn-ghost btn-sm">
                    <GitFork className="h-3.5 w-3.5" /> Edit in Composer
                  </button>
                  <button type="button" onClick={() => instantLaunch(preview)} disabled={launchingId === preview.id} className="btn-signal btn-sm">
                    {launchingId === preview.id ? <Spinner className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    Instant Launch &amp; Compile
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PublishModal open={publishOpen} onClose={() => setPublishOpen(false)} onCreated={(bp) => setBlueprints((list) => [bp, ...list])} />
    </div>
  );
}
