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
  Plus,
  RefreshCw,
  ScrollText,
  Square,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useStream } from "@/hooks/useStream";
import { useResource } from "@/hooks/useResource";
import { unitPrompt } from "@/lib/graph";
import { AUTONOMY, STATUS } from "@/lib/constants";
import { download, formatTokens, slug } from "@/lib/format";
import Markdown from "@/components/common/Markdown";
import Confirm from "@/components/common/Confirm";
import { AgentTag, PhaseBadge } from "@/components/common/Badges";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, Spinner } from "@/components/common/States";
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

function SideRail({ mission, units, criticalPath, onSelect }) {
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
  const [drawer, setDrawer] = useState({ open: false, unit: null });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const autoStarted = useRef(false);

  const mission = data?.mission;
  const units = data?.units || [];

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

  const tabInit = useRef(false);
  useEffect(() => {
    if (!data || tabInit.current) return;
    tabInit.current = true;
    if (data.units?.length) setTab("graph");
  }, [data]);

  const plan = async () => {
    setPlanning(true);
    try {
      const res = await api.post("/ai/decompose", { mission_id: id, replace: true });
      await reload();
      setTab("graph");
      toast.success(`Planned ${res.data.units.length} work units`, { description: `Critical path: ${res.data.critical_path.join(" → ")}` });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPlanning(false);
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
    await api.put(`/missions/${id}`, { title });
    reload();
  };

  const move = async (unit, status) => {
    if (status !== "todo" && unit.blocked_by?.length) {
      toast.warning(`${unit.key} is waiting on ${unit.blocked_by.join(", ")}`, { description: "Moved anyway. Verify upstream contracts exist." });
    }
    setData((d) => ({ ...d, units: d.units.map((u) => (u.id === unit.id ? { ...u, status } : u)) }));
    try {
      await api.patch(`/units/${unit.id}`, { status });
      if (status === "done") toast.success(`${unit.key} verified`, { description: STATUS.done.label });
    } catch (err) {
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

  const remove = async () => {
    await api.delete(`/missions/${id}`);
    toast.success("Mission deleted");
    navigate("/app/missions");
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-72" />
        <div className="skeleton h-6 w-96" />
        <div className="skeleton h-[420px]" />
      </div>
    );
  }
  if (error && !data) {
    return <EmptyState icon={TriangleAlert} title="Mission unavailable" body={error} action={<Link className="btn-ghost" to="/app/missions">Back to Missions</Link>} />;
  }
  if (!mission) return null;

  const tabs = [
    ["spec", "Charter", ScrollText],
    ["graph", "Work Graph", Network],
    ["board", "Execution Board", Kanban],
  ];

  return (
    <div>
      <Link to="/app/missions" className="mb-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-3 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Missions Portfolio
      </Link>

      <div className="flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <PhaseBadge phase={mission.phase} />
            <span className="label">Charter · {units.length} work units</span>
          </div>
          {editingTitle ? (
            <input
              autoFocus
              defaultValue={mission.title}
              onBlur={(e) => saveTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="title w-full min-w-0 border-b-2 border-sig bg-transparent text-[38px] text-ink focus:outline-none md:text-[48px]"
            />
          ) : (
            <h1 className="title cursor-text text-[38px] text-ink md:text-[48px]" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
              {mission.title}
            </h1>
          )}
          <p className="mt-3 max-w-3xl text-[15px] leading-7 text-ink-2">{mission.description || mission.intent}</p>
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {mission.stack.map((s) => (
              <span key={s} className="chip">{s}</span>
            ))}
            {mission.repo && <span className="chip">{mission.repo}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportHandoff} disabled={!mission.spec}>
            <Download className="h-4 w-4" /> Export Handoff
          </button>
          <button className="btn-danger h-10 w-10 p-0" onClick={() => setConfirmDelete(true)} aria-label="Delete mission">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex rounded-full border border-line-strong bg-paper-50 p-1 shadow-sm" role="tablist">
          {tabs.map(([k, label, Icon]) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-all md:flex-none",
                tab === k ? "bg-forest text-paper-50 shadow-sm" : "text-ink-3 hover:text-ink",
              )}
            >
              <Icon className={cn("h-3.5 w-3.5", tab === k && "text-sig-light")} />
              <span>{label}</span>
              {k !== "spec" && units.length > 0 && (
                <span className={cn("font-mono text-[10.5px]", tab === k ? "text-sig-light" : "text-ink-4")}>{units.length}</span>
              )}
            </button>
          ))}
        </div>
        <Stepper phase={mission.phase} />
      </div>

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
                      {tab === "graph" ? "Hover a node to trace dependencies. Click any card to inspect its brief." : "Drag cards across execution columns. Locked cards await upstream merges."}
                    </p>
                    <button className="btn-ghost btn-sm" onClick={() => setDrawer({ open: true, unit: null })}>
                      <Plus className="h-3.5 w-3.5" /> Add Unit
                    </button>
                  </div>
                  {tab === "graph" ? (
                    <WorkGraph units={units} criticalPath={data.critical_path} onSelect={(u) => setDrawer({ open: true, unit: u })} selectedId={drawer.unit?.id} />
                  ) : (
                    <Board units={units} onMove={move} onSelect={(u) => setDrawer({ open: true, unit: u })} />
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {tab !== "spec" && units.length > 0 && <SideRail mission={mission} units={units} criticalPath={data.critical_path} onSelect={(u) => u && setDrawer({ open: true, unit: u })} />}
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
