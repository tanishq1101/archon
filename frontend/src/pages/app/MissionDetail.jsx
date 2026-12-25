import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Kanban,
  Network,
  PencilLine,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  Share2,
  SlidersHorizontal,
  Square,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useModal } from "@/hooks/useModal";
import { api, errorMessage } from "@/lib/api";
import { useStream } from "@/hooks/useStream";
import { useResource } from "@/hooks/useResource";
import { unitPrompt } from "@/lib/graph";
import { AUTONOMY, BLUEPRINT_CATEGORIES, STATUS } from "@/lib/constants";
import { download, formatTokens, slug } from "@/lib/format";
import Markdown from "@/components/common/Markdown";
import SegmentedTabs from "@/components/common/SegmentedTabs";
import Confirm from "@/components/common/Confirm";
import { AgentTag, PhaseBadge } from "@/components/common/Badges";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, Spinner } from "@/components/common/States";
import { DetailSkeleton } from "@/components/common/Loaders";
import WorkGraph from "@/components/mission/WorkGraph";
import Board from "@/components/mission/Board";
import UnitDrawer from "@/components/mission/UnitDrawer";
import PlanningOverlay from "@/components/mission/PlanningOverlay";
import { cn } from "@/lib/utils";

const STAGES = ["draft", "specced", "planned", "executing", "shipped"];
const STAGE_LABEL = { draft: "Intent", specced: "Charter", planned: "Graph", executing: "Execute", shipped: "Verified" };

function Stepper({ phase }) {
  const idx = STAGES.indexOf(phase);
  return (
    <ol className="flex overflow-x-auto rounded-full border border-line-strong bg-paper-50 p-1 shadow-sm" aria-label="Mission phase">
      {STAGES.map((s, i) => (
        <li
          key={s}
          aria-current={i === idx ? "step" : undefined}
          className={cn(
            "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors",
            i < idx ? "text-go" : i === idx ? "bg-forest text-paper-50" : "text-ink-4",
          )}
        >
          {i < idx ? <Check className="h-3 w-3" /> : <span className="num">{i + 1}</span>}
          <span className={cn(i !== idx && "sr-only sm:not-sr-only")}>{STAGE_LABEL[s]}</span>
        </li>
      ))}
    </ol>
  );
}

function MissionSettingsModal({ open, mission, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: "",
    autonomy: "supervised",
    budget_tokens: 1_500_000,
    repo: "",
    constraints: "",
    stackText: "",
  });
  const [saving, setSaving] = useState(false);
  useModal(open, onClose);

  useEffect(() => {
    if (!open || !mission) return;
    setForm({
      title: mission.title || "",
      autonomy: mission.autonomy || "supervised",
      budget_tokens: mission.budget_tokens || 1_500_000,
      repo: mission.repo || "",
      constraints: mission.constraints || "",
      stackText: (mission.stack || []).join(", "),
    });
  }, [open, mission]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/missions/${mission.id}`, {
        title: form.title,
        autonomy: form.autonomy,
        budget_tokens: Number(form.budget_tokens) || 1_500_000,
        repo: form.repo,
        constraints: form.constraints,
        stack: form.stackText.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("Mission settings updated");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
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
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/60 p-4 backdrop-blur-sm"
        >
          <motion.form
            onSubmit={save}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            <div className="flex items-center justify-between bg-forest px-6 py-4 text-paper-50">
              <h2 className="font-serif text-xl">Mission Governance Settings</h2>
              <button type="button" onClick={onClose} aria-label="Close settings" className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <label className="block">
                <span className="label mb-1.5 block">Mission Title</span>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="field" required />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="label mb-1.5 block">Autonomy Policy</span>
                  <select value={form.autonomy} onChange={(e) => setForm((f) => ({ ...f, autonomy: e.target.value }))} className="field">
                    {AUTONOMY.map((a) => (
                      <option key={a.id} value={a.id}>{a.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="label mb-1.5 block">Token Budget Cap</span>
                  <input
                    type="number"
                    min={100000}
                    step={250000}
                    value={form.budget_tokens}
                    onChange={(e) => setForm((f) => ({ ...f, budget_tokens: e.target.value }))}
                    className="field font-mono"
                  />
                </label>
              </div>
              <label className="block">
                <span className="label mb-1.5 block">Repository</span>
                <input value={form.repo} onChange={(e) => setForm((f) => ({ ...f, repo: e.target.value }))} placeholder="github.com/acme/repo" className="field font-mono text-[13px]" />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Stack (comma separated)</span>
                <input value={form.stackText} onChange={(e) => setForm((f) => ({ ...f, stackText: e.target.value }))} className="field font-mono text-[13px]" />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Constraints</span>
                <textarea rows={3} value={form.constraints} onChange={(e) => setForm((f) => ({ ...f, constraints: e.target.value }))} className="field leading-6" />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving && <Spinner />} Save Settings
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PublishBlueprintModal({ open, mission, units, onClose }) {
  const navigate = useNavigate();
  const [category, setCategory] = useState("Distributed Systems");
  const [summary, setSummary] = useState("");
  const [publishing, setPublishing] = useState(false);
  useModal(open, onClose);

  useEffect(() => {
    if (open && mission) {
      setSummary(mission.description || mission.intent.slice(0, 180));
    }
  }, [open, mission]);

  const publish = async (e) => {
    e.preventDefault();
    setPublishing(true);
    try {
      const waves = Math.max(1, ...units.map((u) => u.wave || 1));
      await api.post("/community/blueprints", {
        title: mission.title,
        category,
        summary: summary.trim().length >= 10 ? summary.trim() : `${mission.title} — verified multi-agent playbook.`,
        intent: mission.intent || mission.description || mission.title,
        constraints: mission.constraints || "",
        stack: mission.stack || [],
        autonomy: mission.autonomy || "supervised",
        budget_tokens: Math.max(100_000, mission.budget_tokens || 1_500_000),
        waves,
        units_count: Math.max(1, units.length),
      });
      toast.success("Published to Collective Blueprints Library", {
        action: { label: "View Library", onClick: () => navigate("/app/blueprints") },
      });
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPublishing(false);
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
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/60 p-4 backdrop-blur-sm"
        >
          <motion.form
            onSubmit={publish}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            <div className="flex items-center justify-between bg-forest px-6 py-4 text-paper-50">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">Collective Sharing</div>
                <h2 className="font-serif text-xl">Publish as Community Blueprint</h2>
              </div>
              <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-[13.5px] leading-6 text-ink-3">
                Share a sanitized template of <strong className="text-ink">{mission.title}</strong> ({units.length} units) so other Collective builders can star and fork it. Private Vault docs are never shared.
              </p>
              <label className="block">
                <span className="label mb-1.5 block">Domain Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                  {BLUEPRINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Public Blueprint Summary</span>
                <textarea rows={3} required minLength={10} value={summary} onChange={(e) => setSummary(e.target.value)} className="field leading-6" />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={publishing} className="btn-signal">
                {publishing ? <Spinner /> : <Share2 className="h-4 w-4" />} Publish Blueprint
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function WaveHandoffModal({ result, missionTitle, onClose }) {
  useModal(Boolean(result), onClose);
  return (
    <AnimatePresence>
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-paper-50 shadow-panel"
          >
            <div className="flex items-center justify-between bg-forest px-6 py-4 text-paper-50">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-sig-light">
                  Wave {result.wave} Dispatched · {result.dispatched.join(", ")}
                </div>
                <h2 className="font-serif text-xl">Parallel Wave Agent Handoff</h2>
              </div>
              <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-paper-200 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <Markdown>{result.handoff}</Markdown>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-paper-100/70 px-6 py-4">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => navigator.clipboard.writeText(result.handoff).then(() => toast.success(`Wave ${result.wave} handoff copied`))}
              >
                <Copy className="h-4 w-4" /> Copy Wave Markdown
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => download(`${slug(missionTitle)}-wave-${result.wave}.md`, result.handoff)}
              >
                <Download className="h-4 w-4" /> Download .md
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SpecPanel({ mission, spec, onCompile, onSaveSpec, onPlan, planning, hasUnits }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const live = spec.streaming || spec.output;
  const text = live ? spec.output : mission.spec;

  if (!text && !spec.streaming) {
    return (
      <EmptyState
        icon={ScrollText}
        image="/images/orchestration-studio.jpg"
        title="No specification charter yet"
        body="Compile your intent into objective, non-goals, constraints, and verifiable acceptance checks grounded in your Context Vault."
        action={
          <button className="btn-primary" onClick={onCompile}>
            <ScrollText className="h-4 w-4" /> Compile Specification
          </button>
        }
      />
    );
  }

  return (
    <div className="sheet overflow-hidden">
      <div className="sheet-head flex-wrap bg-paper-100/70">
        <span className="label text-ink">Specification Charter · {mission.title}</span>
        {spec.streaming && (
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-sig-deep">
            <span className="h-2 w-2 animate-pulse rounded-full bg-sig" /> compiling
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-1.5">
          {spec.streaming ? (
            <button className="btn-quiet btn-sm" onClick={spec.stop}>
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          ) : editing ? (
            <>
              <button className="btn-quiet btn-sm" onClick={() => setEditing(false)}>Cancel</button>
              <button
                className="btn-primary btn-sm"
                onClick={async () => {
                  await onSaveSpec(draft);
                  setEditing(false);
                }}
              >
                <Check className="h-3.5 w-3.5" /> Save Charter
              </button>
            </>
          ) : (
            <>
              <button
                className="btn-quiet btn-sm"
                onClick={() => {
                  setDraft(mission.spec);
                  setEditing(true);
                }}
              >
                <PencilLine className="h-3.5 w-3.5" /> Edit
              </button>
              <button className="btn-quiet btn-sm" onClick={() => navigator.clipboard.writeText(mission.spec).then(() => toast.success("Specification copied"))}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              <button className="btn-quiet btn-sm" onClick={onCompile}>
                <RefreshCw className="h-3.5 w-3.5" /> Recompile
              </button>
            </>
          )}
        </div>
      </div>
      <ErrorNote>{spec.error}</ErrorNote>
      {editing ? (
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-[520px] w-full resize-y bg-paper-50 p-6 font-mono text-[13px] leading-6 text-ink focus:outline-none" />
      ) : (
        <div className="px-6 py-5 md:px-10 md:py-7">
          <Markdown streaming={spec.streaming}>{text}</Markdown>
        </div>
      )}
      {!spec.streaming && !editing && mission.spec && (
        <div className="flex flex-col gap-3 border-t border-line bg-paper-100/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-2">{hasUnits ? "Re-planning replaces the current execution graph." : "Charter approved? Decompose into parallel agent units."}</p>
          <button className="btn-signal" disabled={planning} onClick={onPlan}>
            {planning ? <Spinner /> : <Network className="h-4 w-4" />} {hasUnits ? "Re-plan Work Graph" : "Plan Work Graph"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function SideRail({ mission, units, criticalPath, onSelect, onDispatchWave, dispatching }) {
  const p = mission.progress;
  const ready = units.filter((u) => u.ready);
  const over = p.est_tokens > mission.budget_tokens;
  const budgetPct = Math.min(100, (p.est_tokens / (mission.budget_tokens || 1)) * 100);
  return (
    <aside className="space-y-4">
      <div className="sheet overflow-hidden">
        <div className="sheet-head">
          <span className="label text-ink">Progress</span>
          <span className="label num">{p.done}/{p.total}</span>
        </div>
        <div className="p-5">
          <div className="flex items-end justify-between">
            <span className="display text-[52px] text-ink">
              {p.percent}
              <span className="text-[26px] text-sig-deep">%</span>
            </span>
            <span className="pb-1 text-right font-mono text-[11px] leading-5 text-ink-3">
              {p.running} active
              <br />
              {p.review} in review
            </span>
          </div>
          <Meter percent={p.percent} cells={18} className="mt-4" />
        </div>
        <div className="border-t border-line bg-paper-100/50 p-5">
          <div className="mb-1.5 flex justify-between font-mono text-[11px] text-ink-3">
            <span>Token Budget</span>
            <span className={over ? "font-semibold text-stop" : ""}>
              {formatTokens(p.est_tokens)} / {formatTokens(mission.budget_tokens)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-paper-200">
            <motion.div className={cn("h-full rounded-full", over ? "bg-stop" : "bg-forest")} initial={{ width: 0 }} animate={{ width: `${budgetPct}%` }} />
          </div>
          {over && (
            <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-4 text-stop">
              <TriangleAlert className="mt-px h-3 w-3 shrink-0" /> Estimate exceeds mission token cap.
            </p>
          )}
        </div>
      </div>

      {criticalPath.length > 0 && (
        <div className="sheet overflow-hidden">
          <div className="sheet-head">
            <span className="label text-ink">Critical Path</span>
            <span className="h-0.5 w-6 rounded-full bg-sig" />
          </div>
          <div className="p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {criticalPath.map((k, i) => (
                <span key={k} className="flex items-center gap-1.5">
                  <button
                    onClick={() => onSelect(units.find((u) => u.key === k))}
                    className="rounded-full border border-sig/40 bg-sig-tint px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sig-deep transition-colors hover:bg-sig hover:text-white"
                  >
                    {k}
                  </button>
                  {i < criticalPath.length - 1 && <span className="h-px w-2 bg-sig/60" />}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-5 text-ink-3">Longest dependency chain by complexity. Prioritize these units first.</p>
          </div>
        </div>
      )}

      <div className="sheet overflow-hidden">
        <div className="sheet-head">
          <span className="label text-ink">Ready to Dispatch</span>
          <span className="font-mono text-[11px] font-semibold text-go">{ready.length}</span>
        </div>
        {ready.length > 0 && (
          <div className="border-b border-line bg-paper-100/50 px-4 py-3">
            <button
              type="button"
              onClick={onDispatchWave}
              disabled={dispatching}
              className="btn-signal btn-sm w-full"
            >
              {dispatching ? <Spinner className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              Dispatch Next Ready Wave
            </button>
          </div>
        )}
        <div className="divide-y divide-line">
          {ready.slice(0, 6).map((u) => (
            <div key={u.id} className="group flex items-center gap-2 py-2.5 pl-4 pr-2.5 transition-colors hover:bg-paper-100/60">
              <button className="min-w-0 flex-1 text-left" onClick={() => onSelect(u)}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-ink">{u.key}</span>
                  <AgentTag agent={u.agent} compact />
                </div>
                <div className="mt-0.5 truncate text-[12.5px] text-ink-2">{u.title}</div>
              </button>
              <button
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-3 hover:bg-paper-200 hover:text-ink"
                title="Copy agent prompt"
                aria-label={`Copy prompt for ${u.key}`}
                onClick={() => navigator.clipboard.writeText(unitPrompt(u, mission)).then(() => toast.success(`${u.key} prompt copied`))}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!ready.length && <p className="px-4 py-4 text-[12px] text-ink-3">{units.length ? "No unblocked units right now." : "Plan the graph to inspect dispatchable units."}</p>}
        </div>
      </div>

      <div className="sheet p-5">
        <div className="label mb-1.5">Autonomy Governance</div>
        <div className="font-serif text-lg text-ink">{AUTONOMY.find((a) => a.id === mission.autonomy)?.label}</div>
        <p className="mt-1 text-[12.5px] leading-5 text-ink-3">{AUTONOMY.find((a) => a.id === mission.autonomy)?.hint}</p>
      </div>
    </aside>
  );
}

export default function MissionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, setData, loading, error, reload } = useResource(`/missions/${id}`);
  const spec = useStream();
  const [tab, setTab] = useState("spec");
  const [planning, setPlanning] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [waveResult, setWaveResult] = useState(null);
  const [drawer, setDrawer] = useState({ open: false, unit: null });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const autoStarted = useRef(false);
  const tabInit = useRef(false);

  useEffect(() => {
    autoStarted.current = false;
    tabInit.current = false;
    setTab("spec");
    setDrawer({ open: false, unit: null });
    spec.reset();
  }, [id, spec.reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const mission = data?.mission;
  const units = data?.units || [];
  const collisions = data?.collisions || [];

  const compile = useCallback(async () => {
    setTab("spec");
    const text = await spec.run("/ai/spec", { mission_id: id });
    if (text) {
      await reload();
      spec.reset();
      toast.success("Specification charter compiled");
    }
  }, [id, spec, reload]);

  useEffect(() => {
    if (mission && params.get("compile") && !mission.spec && !autoStarted.current) {
      autoStarted.current = true;
      setParams({}, { replace: true });
      compile();
    }
  }, [mission, params, setParams, compile]);

  useEffect(() => {
    if (!data || data.mission?.id !== id || tabInit.current) return;
    tabInit.current = true;
    if (data.units?.length) setTab("graph");
  }, [data, id]);

  const plan = async () => {
    setPlanning(true);
    try {
      const res = await api.post("/ai/decompose", { mission_id: id, replace: true }, { timeout: 270_000 });
      await reload();
      setTab("graph");
      toast.success(`Planned ${res.data.units.length} work units`, { description: `Critical path: ${res.data.critical_path.join(" → ")}` });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPlanning(false);
    }
  };

  const dispatchWave = async () => {
    setDispatching(true);
    try {
      const res = await api.post(`/missions/${id}/dispatch-wave`);
      await reload();
      setWaveResult(res.data);
      toast.success(`Dispatched Wave ${res.data.wave} (${res.data.dispatched.join(", ")})`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDispatching(false);
    }
  };

  const saveSpec = async (text) => {
    try {
      await api.put(`/missions/${id}`, { spec: text });
      await reload();
      toast.success("Charter saved");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const saveTitle = async (title) => {
    setEditingTitle(false);
    if (!title.trim() || title === mission.title) return;
    const previous = mission.title;
    setData((d) => ({ ...d, mission: { ...d.mission, title } }));
    try {
      await api.put(`/missions/${id}`, { title });
      toast.success("Mission renamed");
    } catch (err) {
      setData((d) => ({ ...d, mission: { ...d.mission, title: previous } }));
      toast.error(errorMessage(err));
    }
    reload();
  };

  const move = async (unit, status) => {
    if (status !== "todo" && unit.blocked_by?.length) {
      toast.warning(`${unit.key} is waiting on ${unit.blocked_by.join(", ")}`, { description: "Moved anyway. Verify upstream contracts exist." });
    }
    const previousStatus = unit.status;
    setData((d) => ({ ...d, units: d.units.map((u) => (u.id === unit.id ? { ...u, status } : u)) }));
    try {
      await api.patch(`/units/${unit.id}`, { status });
      if (status === "done") toast.success(`${unit.key} verified`, { description: STATUS.done.label });
    } catch (err) {
      setData((d) => ({ ...d, units: d.units.map((u) => (u.id === unit.id ? { ...u, status: previousStatus } : u)) }));
      toast.error(errorMessage(err));
    }
    reload();
  };

  const exportHandoff = async () => {
    try {
      const res = await api.get(`/missions/${id}/handoff`, { responseType: "text" });
      download(`${slug(mission.title)}-handoff.md`, res.data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const duplicateMission = async () => {
    try {
      const { data: copy } = await api.post(`/missions/${id}/duplicate`);
      toast.success(`Duplicated "${mission.title}"`);
      navigate(`/app/missions/${copy.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/missions/${id}`);
      toast.success("Mission deleted");
      navigate("/app/missions");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading && (!data || data.mission?.id !== id)) {
    return <DetailSkeleton />;
  }
  if (error && !data) {
    return <EmptyState icon={TriangleAlert} title="Mission unavailable" body={error} action={<Link className="btn-ghost" to="/app/missions">Back to Missions</Link>} />;
  }
  if (!mission) return null;

  const tabs = [
    ["spec", "Spec", ScrollText],
    ["graph", "Work Graph", Network],
    ["board", "Execution Board", Kanban],
  ];

  return (
    <div>
      <Link to="/app/missions" className="mb-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-3 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All Missions
      </Link>

      <div className="space-y-4 border-b border-line pb-6">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <PhaseBadge phase={mission.phase} />
            <span className="label">Mission · {units.length} work units</span>
          </div>
          {editingTitle ? (
            <input
              autoFocus
              defaultValue={mission.title}
              onBlur={(e) => saveTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") setEditingTitle(false);
              }}
              className="title w-full min-w-0 border-b-2 border-sig bg-transparent text-[36px] text-ink focus:outline-none md:text-[44px]"
            />
          ) : (
            <div className="flex items-center gap-3">
              <h1 className="title cursor-text text-[36px] text-ink md:text-[44px]" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
                {mission.title}
              </h1>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-4 hover:bg-paper-200 hover:text-ink"
                aria-label="Rename mission"
                title="Rename mission"
              >
                <PencilLine className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <p className="mt-2.5 max-w-4xl text-[15px] leading-7 text-ink-2">{mission.description || mission.intent}</p>
        </div>
        <div className="flex flex-col gap-3 pt-1 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {mission.stack.map((s) => (
              <span key={s} className="chip">{s}</span>
            ))}
            {mission.repo && <span className="chip whitespace-nowrap">{mission.repo}</span>}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button className="btn-ghost btn-sm" onClick={() => setSettingsOpen(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Settings
            </button>
            <button className="btn-ghost btn-sm" onClick={duplicateMission} title="Clone this mission and work graph">
              <Copy className="h-3.5 w-3.5" /> Duplicate
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setPublishOpen(true)} disabled={!mission.spec}>
              <Share2 className="h-3.5 w-3.5" /> Share Blueprint
            </button>
            <button className="btn-ghost btn-sm" onClick={exportHandoff} disabled={!mission.spec}>
              <Download className="h-3.5 w-3.5" /> Handoff
            </button>
            <button className="btn-danger h-8 w-8 p-0" onClick={() => setConfirmDelete(true)} aria-label="Delete mission">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SegmentedTabs
          ariaLabel="Mission views"
          value={tab}
          onChange={setTab}
          items={tabs.map(([id, label, icon]) => ({ id, label, icon, count: id === "spec" ? null : units.length }))}
        />
        <Stepper phase={mission.phase} />
      </div>

      {/* File-Scope Collision Warning */}
      {collisions.length > 0 && tab !== "spec" && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-stop/35 bg-stop-tint px-5 py-3.5 text-[13px] text-ink">
          <TriangleAlert className="h-4 w-4 shrink-0 text-stop" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-stop">File-scope collision detected:</span>{" "}
            {collisions.map((c, idx) => (
              <span key={idx} className="mr-3 inline-flex items-center gap-1">
                Wave {c.wave}:{" "}
                {c.units.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      const found = units.find((u) => u.key === k);
                      if (found) setDrawer({ open: true, unit: found });
                    }}
                    className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stop underline"
                  >
                    {k}
                  </button>
                ))}
                <span className="font-mono text-[11px] text-ink-3">({c.paths.join(", ")})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className={cn("mt-6 grid gap-6", tab !== "spec" && units.length && "xl:grid-cols-[minmax(0,1fr)_310px]")}>
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {tab === "spec" && (
                <SpecPanel mission={mission} spec={spec} onCompile={compile} onSaveSpec={saveSpec} onPlan={plan} planning={planning} hasUnits={units.length > 0} />
              )}
              {tab !== "spec" && !units.length && (
                <EmptyState
                  icon={Network}
                  image="/images/blueprint-distributed.jpg"
                  title={mission.spec ? "No work graph yet" : "Compile the charter first"}
                  body={mission.spec ? "Decompose the specification into parallel agent units with file boundaries and verification commands." : "The work graph is planned directly from the compiled charter."}
                  action={
                    mission.spec ? (
                      <button className="btn-primary" onClick={plan} disabled={planning}>
                        <Network className="h-4 w-4" /> Plan Work Graph
                      </button>
                    ) : (
                      <button className="btn-primary" onClick={compile}>
                        <ScrollText className="h-4 w-4" /> Compile Charter
                      </button>
                    )
                  }
                />
              )}
              {tab !== "spec" && units.length > 0 && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono text-[11.5px] text-ink-3">
                      {tab === "graph" ? "Hover a node to trace dependencies. Click any card to inspect or dispatch." : "Drag cards across columns or use quick-advance buttons."}
                    </p>
                    <button className="btn-ghost btn-sm" onClick={() => setDrawer({ open: true, unit: null })}>
                      <Plus className="h-3.5 w-3.5" /> Add Unit
                    </button>
                  </div>
                  {tab === "graph" ? (
                    <WorkGraph
                      units={units}
                      criticalPath={data.critical_path}
                      collisions={collisions}
                      onSelect={(u) => setDrawer({ open: true, unit: u })}
                      selectedId={drawer.unit?.id}
                    />
                  ) : (
                    <Board units={units} mission={mission} onMove={move} onSelect={(u) => setDrawer({ open: true, unit: u })} />
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {tab !== "spec" && units.length > 0 && (
          <SideRail
            mission={mission}
            units={units}
            criticalPath={data.critical_path}
            onSelect={(u) => u && setDrawer({ open: true, unit: u })}
            onDispatchWave={dispatchWave}
            dispatching={dispatching}
          />
        )}
      </div>

      <UnitDrawer
        open={drawer.open}
        unit={drawer.unit}
        mission={mission}
        units={units}
        onClose={() => setDrawer((d) => ({ ...d, open: false }))}
        onSaved={reload}
        onDeleted={reload}
      />
      <MissionSettingsModal open={settingsOpen} mission={mission} onClose={() => setSettingsOpen(false)} onSaved={reload} />
      <PublishBlueprintModal open={publishOpen} mission={mission} units={units} onClose={() => setPublishOpen(false)} />
      <WaveHandoffModal result={waveResult} missionTitle={mission.title} onClose={() => setWaveResult(null)} />
      <PlanningOverlay open={planning} />
      <Confirm
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this mission?"
        description="The charter and all decomposed work units are permanently deleted. Vault records remain intact."
        confirmLabel="Delete Mission"
        onConfirm={remove}
      />
    </div>
  );
}
