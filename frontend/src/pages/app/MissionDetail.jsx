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
import { Ring } from "@/components/common/Numbers";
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
    <div className="flex items-center gap-1.5 overflow-x-auto">
      {STAGES.map((s, i) => (
        <div key={s} className="flex items-center gap-1.5">
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider",
              i < idx ? "border-ion/30 text-ion" : i === idx ? "border-ember/50 bg-ember/10 text-ember-soft" : "border-white/[0.07] text-fog-4",
            )}
          >
            {i < idx ? <Check className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            <span className={cn(i !== idx && "sr-only sm:not-sr-only")}>{STAGE_LABEL[s]}</span>
          </span>
          {i < STAGES.length - 1 && <span className={cn("h-px w-2.5 sm:w-4", i < idx ? "bg-ion/40" : "bg-white/10")} />}
        </div>
      ))}
    </div>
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
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-5 py-3">
        <span className="label">Mission spec</span>
        {spec.streaming && (
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-ember-soft">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" /> compiling
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-1">
          {spec.streaming ? (
            <button className="btn-quiet py-1.5 text-xs" onClick={spec.stop}>
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          ) : editing ? (
            <>
              <button className="btn-quiet py-1.5 text-xs" onClick={() => setEditing(false)}>Cancel</button>
              <button
                className="btn-primary py-1.5 text-xs"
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
              <button className="btn-quiet py-1.5 text-xs" onClick={() => { setDraft(mission.spec); setEditing(true); }}>
                <PencilLine className="h-3.5 w-3.5" /> Edit
              </button>
              <button className="btn-quiet py-1.5 text-xs" onClick={() => navigator.clipboard.writeText(mission.spec).then(() => toast.success("Spec copied"))}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              <button className="btn-quiet py-1.5 text-xs" onClick={onCompile}>
                <RefreshCw className="h-3.5 w-3.5" /> Recompile
              </button>
            </>
          )}
        </div>
      </div>
      <ErrorNote>{spec.error}</ErrorNote>
      {editing ? (
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-[520px] w-full resize-y bg-ink-950/40 p-6 font-mono text-[13px] leading-6 text-fog-2 focus:outline-none" />
      ) : (
        <div className="px-6 py-4 md:px-8">
          <Markdown streaming={spec.streaming}>{text}</Markdown>
        </div>
      )}
      {!spec.streaming && !editing && mission.spec && (
        <div className="flex flex-col gap-3 border-t border-white/[0.06] bg-ink-950/40 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-fog-3">{hasUnits ? "Re-planning replaces the current work graph." : "Happy with the spec? Split it into agent-sized units."}</p>
          <button className="btn-primary" disabled={planning} onClick={onPlan}>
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
  return (
    <aside className="space-y-4">
      <div className="panel p-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Ring percent={p.percent} size={64} />
            <span className="absolute inset-0 grid place-items-center font-mono text-xs text-fog">{p.percent}%</span>
          </div>
          <div>
            <div className="text-sm font-medium text-fog">{p.done} of {p.total} merged</div>
            <div className="mt-0.5 text-xs text-fog-4">{p.running} running · {p.review} in review</div>
          </div>
        </div>
        <div className="mt-5 border-t border-white/[0.05] pt-4">
          <div className="mb-1.5 flex justify-between font-mono text-[11px] text-fog-3">
            <span>Budget</span>
            <span className={over ? "text-amber" : ""}>{formatTokens(p.est_tokens)} / {formatTokens(mission.budget_tokens)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
            <motion.div className={cn("h-full rounded-full", over ? "bg-amber" : "bg-fog-3")} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (p.est_tokens / (mission.budget_tokens || 1)) * 100)}%` }} />
          </div>
          {over && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-4 text-amber">
              <TriangleAlert className="mt-px h-3 w-3 shrink-0" /> Plan estimate exceeds the mission budget.
            </p>
          )}
        </div>
      </div>

      {criticalPath.length > 0 && (
        <div className="panel p-5">
          <div className="label mb-3">Critical path</div>
          <div className="flex flex-wrap items-center gap-1">
            {criticalPath.map((k, i) => (
              <span key={k} className="flex items-center gap-1">
                <button onClick={() => onSelect(units.find((u) => u.key === k))} className="rounded-md border border-ember/30 bg-ember/10 px-1.5 py-0.5 font-mono text-[11px] text-ember-soft hover:bg-ember/20">
                  {k}
                </button>
                {i < criticalPath.length - 1 && <ArrowRight className="h-3 w-3 text-fog-4" />}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-fog-4">The longest chain by complexity. Delays here delay the mission.</p>
        </div>
      )}

      <div className="panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="label">Ready to dispatch</span>
          <span className="font-mono text-[11px] text-ion">{ready.length}</span>
        </div>
        <div className="space-y-2">
          {ready.slice(0, 6).map((u) => (
            <div key={u.id} className="group flex items-center gap-2 rounded-lg border border-white/[0.06] bg-ink-950/40 px-2.5 py-2">
              <button className="min-w-0 flex-1 text-left" onClick={() => onSelect(u)}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-fog-3">{u.key}</span>
                  <AgentTag agent={u.agent} compact />
                </div>
                <div className="mt-1 truncate text-xs text-fog-2">{u.title}</div>
              </button>
              <button
                className="rounded-md p-1.5 text-fog-4 hover:bg-white/5 hover:text-fog"
                title="Copy agent prompt"
                aria-label={`Copy prompt for ${u.key}`}
                onClick={() => navigator.clipboard.writeText(unitPrompt(u, mission)).then(() => toast.success(`${u.key} prompt copied`))}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!ready.length && <p className="text-xs text-fog-4">{units.length ? "Nothing unblocked right now." : "Plan the graph to see dispatchable units."}</p>}
        </div>
      </div>

      <div className="panel p-5 text-xs leading-5 text-fog-3">
        <div className="label mb-2">Autonomy</div>
        <div className="text-sm text-fog">{AUTONOMY.find((a) => a.id === mission.autonomy)?.label}</div>
        <p className="mt-1">{AUTONOMY.find((a) => a.id === mission.autonomy)?.hint}</p>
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
      <Link to="/app/missions" className="mb-5 inline-flex items-center gap-1.5 text-xs text-fog-4 hover:text-fog-2">
        <ArrowLeft className="h-3.5 w-3.5" /> Missions
      </Link>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            {editingTitle ? (
              <input
                autoFocus
                defaultValue={mission.title}
                onBlur={(e) => saveTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                className="min-w-0 bg-transparent text-[28px] font-semibold tracking-tight text-fog focus:outline-none"
              />
            ) : (
              <h1 className="cursor-text text-[28px] font-semibold tracking-tight text-fog" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
                {mission.title}
              </h1>
            )}
            <PhaseBadge phase={mission.phase} />
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-fog-3">{mission.description || mission.intent}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {mission.stack.map((s) => (
              <span key={s} className="chip">{s}</span>
            ))}
            {mission.repo && <span className="chip font-mono">{mission.repo}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportHandoff} disabled={!mission.spec}>
            <Download className="h-4 w-4" /> Export handoff
          </button>
          <button className="btn-quiet" onClick={() => setConfirmDelete(true)} aria-label="Delete mission">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-b border-white/[0.06] pb-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
          {tabs.map(([k, label, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={cn("relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px]", tab === k ? "text-fog" : "text-fog-4 hover:text-fog-2")}>
              {tab === k && <motion.span layoutId="mission-tab" className="absolute inset-0 rounded-lg bg-white/[0.07]" />}
              <Icon className="relative h-3.5 w-3.5" />
              <span className="relative">{label}</span>
              {k !== "spec" && units.length > 0 && <span className="relative font-mono text-[10px] text-fog-4">{units.length}</span>}
            </button>
          ))}
        </div>
        <Stepper phase={mission.phase} />
      </div>

      <div className={cn("mt-6 grid gap-6", tab !== "spec" && units.length && "xl:grid-cols-[1fr_300px]")}>
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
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
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-fog-4">
                      {tab === "graph" ? "Hover a unit to trace its dependencies. Click to open it." : "Drag units between columns. Locked units are waiting on dependencies."}
                    </p>
                    <button className="btn-ghost py-1.5 text-xs" onClick={() => setDrawer({ open: true, unit: null })}>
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
