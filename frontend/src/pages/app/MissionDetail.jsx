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
const STAGE_LABEL = { draft: "Intent", specced: "Spec", planned: "Graph", executing: "Execute", shipped: "Shipped" };

function Stepper({ phase }) {
  const idx = STAGES.indexOf(phase);
  return (
    <ol className="flex overflow-x-auto border border-ink" aria-label="Mission phase">
      {STAGES.map((s, i) => (
        <li
          key={s}
          aria-current={i === idx ? "step" : undefined}
          className={cn(
            "flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider",
            i > 0 && "border-l border-ink",
            i < idx ? "bg-paper-200 text-ink-2" : i === idx ? "bg-sig text-white" : "text-ink-4",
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
        title="No spec yet"
        body="Compile the intent into objective, non-goals, constraints and acceptance criteria your agents can test against."
        action={
          <button className="btn-primary" onClick={onCompile}>
            <ScrollText className="h-4 w-4" /> Compile spec
          </button>
        }
      />
    );
  }

  return (
    <div className="sheet">
      <div className="sheet-head flex-wrap bg-paper-100">
        <span className="label text-ink">Spec · {mission.title}</span>
        {spec.streaming && (
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-sig-deep">
            <span className="h-2 w-2 animate-pulse bg-sig" /> compiling
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-1">
          {spec.streaming ? (
            <button className="btn-quiet btn-sm" onClick={spec.stop}>
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          ) : editing ? (
            <>
              <button className="btn-quiet btn-sm" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button
                className="btn-primary btn-sm"
                onClick={async () => {
                  await onSaveSpec(draft);
                  setEditing(false);
                }}
              >
                <Check className="h-3.5 w-3.5" /> Save spec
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
              <button className="btn-quiet btn-sm" onClick={() => navigator.clipboard.writeText(mission.spec).then(() => toast.success("Spec copied"))}>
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
        <div className="px-6 py-4 md:px-10 md:py-6">
          <Markdown streaming={spec.streaming}>{text}</Markdown>
        </div>
      )}
      {!spec.streaming && !editing && mission.spec && (
        <div className="flex flex-col gap-3 border-t border-ink bg-paper-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-2">{hasUnits ? "Re-planning replaces the current work graph." : "Happy with the spec? Split it into agent-sized units."}</p>
          <button className="btn-signal" disabled={planning} onClick={onPlan}>
            {planning ? <Spinner /> : <Network className="h-4 w-4" />} {hasUnits ? "Re-plan work graph" : "Plan work graph"} <ArrowRight className="h-4 w-4" />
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
      <div className="sheet">
        <div className="sheet-head">
          <span className="label text-ink">Progress</span>
          <span className="label num">{p.done}/{p.total}</span>
        </div>
        <div className="p-4">
          <div className="flex items-end justify-between">
            <span className="display text-[56px] text-ink">
              {p.percent}
              <span className="text-[28px]">%</span>
            </span>
            <span className="pb-1 text-right font-mono text-[11px] leading-4 text-ink-3">
              {p.running} running
              <br />
              {p.review} in review
            </span>
          </div>
          <Meter percent={p.percent} cells={20} className="mt-3" />
        </div>
        <div className="border-t border-line p-4">
          <div className="mb-1.5 flex justify-between font-mono text-[11px] text-ink-3">
            <span>Budget</span>
            <span className={over ? "font-semibold text-stop" : ""}>
              {formatTokens(p.est_tokens)} / {formatTokens(mission.budget_tokens)}
            </span>
          </div>
          <div className="h-2 bg-paper-200">
            <motion.div className={cn("h-full", over ? "hatch bg-stop" : "bg-ink-3")} initial={{ width: 0 }} animate={{ width: `${budgetPct}%` }} />
          </div>
          {over && (
            <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-4 text-stop">
              <TriangleAlert className="mt-px h-3 w-3 shrink-0" /> Plan estimate exceeds the mission budget.
            </p>
          )}
        </div>
      </div>

      {criticalPath.length > 0 && (
        <div className="sheet">
          <div className="sheet-head">
            <span className="label text-ink">Critical path</span>
            <span className="h-0.5 w-6 bg-sig" />
          </div>
          <div className="p-4">
            <div className="flex flex-wrap items-center gap-1">
              {criticalPath.map((k, i) => (
                <span key={k} className="flex items-center gap-1">
                  <button onClick={() => onSelect(units.find((u) => u.key === k))} className="border border-sig bg-sig-tint px-1.5 py-0.5 font-mono text-[11px] font-semibold text-sig-deep hover:bg-sig hover:text-white">
                    {k}
                  </button>
                  {i < criticalPath.length - 1 && <span className="h-px w-2 bg-sig" />}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-5 text-ink-3">The longest chain by complexity. A delay here delays the mission.</p>
          </div>
        </div>
      )}

      <div className="sheet">
        <div className="sheet-head">
          <span className="label text-ink">Ready to dispatch</span>
          <span className="font-mono text-[11px] font-semibold text-go">{ready.length}</span>
        </div>
        <div>
          {ready.slice(0, 6).map((u) => (
            <div key={u.id} className="group flex items-center gap-2 border-b border-line py-2 pl-4 pr-2 last:border-b-0 hover:bg-paper">
              <button className="min-w-0 flex-1 text-left" onClick={() => onSelect(u)}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-ink">{u.key}</span>
                  <AgentTag agent={u.agent} compact />
                </div>
                <div className="mt-0.5 truncate text-[12.5px] text-ink-2">{u.title}</div>
              </button>
              <button
                className="p-1.5 text-ink-3 hover:bg-paper-200 hover:text-ink"
                title="Copy agent prompt"
                aria-label={`Copy prompt for ${u.key}`}
                onClick={() => navigator.clipboard.writeText(unitPrompt(u, mission)).then(() => toast.success(`${u.key} prompt copied`))}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!ready.length && <p className="px-4 py-3 text-[12px] text-ink-3">{units.length ? "Nothing unblocked right now." : "Plan the graph to see dispatchable units."}</p>}
        </div>
      </div>

      <div className="sheet p-4">
        <div className="label mb-2">Autonomy</div>
        <div className="text-[14px] font-semibold text-ink">{AUTONOMY.find((a) => a.id === mission.autonomy)?.label}</div>
        <p className="mt-1 text-[12px] leading-5 text-ink-3">{AUTONOMY.find((a) => a.id === mission.autonomy)?.hint}</p>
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
      toast.success("Spec compiled");
    }
  }, [id, spec, reload]);

  // Coming from "New mission": compile once, automatically.
  useEffect(() => {
    if (mission && params.get("compile") && !mission.spec && !autoStarted.current) {
      autoStarted.current = true;
      setParams({}, { replace: true });
      compile();
    }
  }, [mission, params, setParams, compile]);

  // Open on the graph when one already exists.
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
      toast.success(`Planned ${res.data.units.length} units`, { description: `Critical path: ${res.data.critical_path.join(" → ")}` });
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
      toast.success("Spec saved");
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
      toast.warning(`${unit.key} is waiting on ${unit.blocked_by.join(", ")}`, { description: "Moved anyway. Make sure its inputs exist." });
    }
    setData((d) => ({ ...d, units: d.units.map((u) => (u.id === unit.id ? { ...u, status } : u)) }));
    try {
      await api.patch(`/units/${unit.id}`, { status });
      if (status === "done") toast.success(`${unit.key} merged`, { description: STATUS.done.label });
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
    return <EmptyState icon={TriangleAlert} title="Mission unavailable" body={error} action={<Link className="btn-ghost" to="/app/missions">Back to missions</Link>} />;
  }
  if (!mission) return null;

  const tabs = [
    ["spec", "Spec", ScrollText],
    ["graph", "Work graph", Network],
    ["board", "Board", Kanban],
  ];

  return (
    <div>
      <Link to="/app/missions" className="mb-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-3 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Missions
      </Link>

      <div className="flex flex-col gap-5 border-b border-ink pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <PhaseBadge phase={mission.phase} />
            <span className="label">Mission · {units.length} units</span>
          </div>
          {editingTitle ? (
            <input
              autoFocus
              defaultValue={mission.title}
              onBlur={(e) => saveTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="title w-full min-w-0 border-b-2 border-sig bg-transparent text-[40px] text-ink focus:outline-none md:text-[52px]"
            />
          ) : (
            <h1 className="title cursor-text text-[40px] text-ink md:text-[52px]" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
              {mission.title}
            </h1>
          )}
          <p className="mt-3 max-w-3xl text-[15px] leading-6 text-ink-2">{mission.description || mission.intent}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {mission.stack.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
            {mission.repo && <span className="chip">{mission.repo}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportHandoff} disabled={!mission.spec}>
            <Download className="h-4 w-4" /> Export handoff
          </button>
          <button className="btn-danger w-10 px-0" onClick={() => setConfirmDelete(true)} aria-label="Delete mission">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex border border-ink" role="tablist">
          {tabs.map(([k, label, Icon], i) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 py-2 text-[13px] font-semibold transition-colors md:flex-none md:px-4",
                i > 0 && "border-l border-ink",
                tab === k ? "bg-ink text-paper-50" : "text-ink-2 hover:bg-paper-200",
              )}
            >
              <Icon className={cn("h-3.5 w-3.5", tab === k && "text-sig")} />
              <span className="sm:hidden">{k === "graph" ? "Graph" : label}</span>
              <span className="hidden sm:inline">{label}</span>
              {k !== "spec" && units.length > 0 && <span className={cn("font-mono text-[10.5px]", tab === k ? "text-paper-300" : "text-ink-4")}>{units.length}</span>}
            </button>
          ))}
        </div>
        <Stepper phase={mission.phase} />
      </div>

      <div className={cn("mt-5 grid gap-6", tab !== "spec" && units.length && "xl:grid-cols-[minmax(0,1fr)_300px]")}>
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {tab === "spec" && (
                <SpecPanel mission={mission} spec={spec} onCompile={compile} onSaveSpec={saveSpec} onPlan={plan} planning={planning} hasUnits={units.length > 0} />
              )}
              {tab !== "spec" && !units.length && (
                <EmptyState
                  icon={Network}
                  title={mission.spec ? "No work graph yet" : "Compile the spec first"}
                  body={mission.spec ? "Split the spec into agent-sized units with dependencies, verify commands and agent routing." : "The work graph is planned from the mission spec."}
                  action={
                    mission.spec ? (
                      <button className="btn-primary" onClick={plan} disabled={planning}>
                        <Network className="h-4 w-4" /> Plan work graph
                      </button>
                    ) : (
                      <button className="btn-primary" onClick={compile}>
                        <ScrollText className="h-4 w-4" /> Compile spec
                      </button>
                    )
                  }
                />
              )}
              {tab !== "spec" && units.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono text-[11.5px] text-ink-3">
                      {tab === "graph" ? "Hover a strip to trace its dependencies. Click to open it." : "Drag strips between bays. Locked strips are waiting on dependencies."}
                    </p>
                    <button className="btn-ghost btn-sm" onClick={() => setDrawer({ open: true, unit: null })}>
                      <Plus className="h-3.5 w-3.5" /> Add unit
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
        description="The spec and every work unit in it are deleted. Vault documents are kept."
        confirmLabel="Delete mission"
        onConfirm={remove}
      />
    </div>
  );
}
