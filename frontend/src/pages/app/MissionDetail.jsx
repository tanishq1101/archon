import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, PencilLine, Play, Plus, Share2, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useStream } from "@/hooks/useStream";
import { useResource } from "@/hooks/useResource";
import { download, formatTokens, slug } from "@/lib/format";
import SegmentedTabs from "@/components/common/SegmentedTabs";
import Confirm from "@/components/common/Confirm";
import Menu from "@/components/common/Menu";
import { PhaseBadge } from "@/components/common/Badges";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, LoadError, Spinner } from "@/components/common/States";
import { DetailSkeleton } from "@/components/common/Loaders";
import WorkGraph from "@/components/mission/WorkGraph";
import Board from "@/components/mission/Board";
import PlanProgress from "@/components/mission/PlanProgress";
import SpecPanel from "@/components/mission/SpecPanel";
import UnitDrawer from "@/components/mission/UnitDrawer";
import { HandoffDialog, PublishDialog, SettingsDialog } from "@/components/mission/MissionDialogs";

const TABS = [
  { id: "spec", label: "Spec" },
  { id: "plan", label: "Plan" },
  { id: "board", label: "Board" },
];

function Title({ mission, onSave }) {
  const [editing, setEditing] = useState(false);
  const cancelled = useRef(false);
  if (editing) {
    return (
      <input
        autoFocus
        defaultValue={mission.title}
        maxLength={120}
        aria-label="Mission title"
        onBlur={(e) => {
          setEditing(false);
          if (!cancelled.current) onSave(e.target.value.trim());
          cancelled.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancelled.current = true;
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
        className="title w-full border-b-2 border-sig bg-transparent text-[32px] text-ink focus:outline-none sm:text-[40px]"
      />
    );
  }
  return (
    <h1 className="title text-[32px] text-ink sm:text-[40px]">
      {mission.title}{" "}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="inline-grid h-9 w-9 place-items-center rounded-full align-middle text-ink-3 hover:bg-paper-200 hover:text-ink"
        aria-label="Rename mission"
        title="Rename"
      >
        <PencilLine className="h-4 w-4" />
      </button>
    </h1>
  );
}

function Progress({ mission, units, dispatching, onDispatch, onAdd }) {
  const p = mission.progress;
  const ready = units.filter((u) => u.ready);
  const wave = Math.min(...ready.map((u) => u.wave || 1));
  const count = ready.filter((u) => (u.wave || 1) === wave).length;
  const over = mission.budget_tokens > 0 && p.est_tokens > mission.budget_tokens;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-8 gap-y-4">
      <div className="min-w-[220px] flex-1">
        <p className="mb-2 text-[15px] text-ink-2">
          <strong className="font-semibold text-ink">
            {p.done} of {p.total} done
          </strong>
          {p.running > 0 && `, ${p.running} running`}
          {p.review > 0 && `, ${p.review} in review`}
        </p>
        <Meter percent={p.percent} className="max-w-md" />
        {over && (
          <p className="mt-2 text-[14px] text-stop">
            The plan needs about {formatTokens(p.est_tokens)} tokens. Your budget is {formatTokens(mission.budget_tokens)}.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn-ghost" onClick={onAdd}>
          <Plus className="h-4 w-4" /> Add unit
        </button>
        {ready.length > 0 && (
          <button type="button" className="btn-primary" onClick={onDispatch} disabled={dispatching}>
            {dispatching ? <Spinner /> : <Play className="h-4 w-4" />} Start {count} {count === 1 ? "unit" : "units"} in wave {wave}
          </button>
        )}
      </div>
    </div>
  );
}

function Collisions({ collisions, units, onSelect }) {
  if (!collisions.length) return null;
  return (
    <div className="mb-5 rounded-xl bg-stop-tint px-5 py-4 text-[14.5px] leading-6 text-ink" role="alert">
      <strong className="font-semibold">Some units in the same wave share files.</strong> Make one wait for the other, or split the files.
      <ul className="mt-2 space-y-1">
        {collisions.map((c, i) => (
          <li key={i}>
            Wave {c.wave}:{" "}
            {c.units.map((k, j) => (
              <span key={k}>
                {j > 0 && " and "}
                <button type="button" className="font-semibold underline underline-offset-4" onClick={() => onSelect(units.find((u) => u.key === k))}>
                  {k}
                </button>
              </span>
            ))}{" "}
            share <code className="break-all font-mono text-[13px]">{c.paths.join(", ")}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Mission({ id }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, setData, error, reload } = useResource(`/missions/${id}`);
  const spec = useStream();
  const planner = useStream();
  const [chosenTab, setTab] = useState(null);
  const [planned, setPlanned] = useState(null); // titles of the plan being written
  const [replan, setReplan] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [handoff, setHandoff] = useState(null);
  const [drawer, setDrawer] = useState({ open: false, unit: null });
  const [dialog, setDialog] = useState(null); // "settings" | "publish" | "delete"
  const autoStarted = useRef(false);

  const mission = data?.mission;
  const units = data?.units || [];
  const collisions = data?.collisions || [];
  const tab = chosenTab || (units.length ? "plan" : "spec");

  const { run: runSpec, reset: resetSpec } = spec;
  const writeSpec = useCallback(async () => {
    setTab("spec");
    const { status } = await runSpec("/ai/spec", { mission_id: id });
    if (status === "done") {
      await reload();
      resetSpec();
      toast.success("Spec ready");
    } else if (status === "stopped") {
      resetSpec();
    }
  }, [id, runSpec, resetSpec, reload]);

  // A new mission arrives with ?compile=1: write its spec straight away.
  useEffect(() => {
    if (!mission || !params.get("compile") || autoStarted.current) return;
    autoStarted.current = true;
    setParams({}, { replace: true });
    if (!mission.spec) writeSpec();
  }, [mission, params, setParams, writeSpec]);

  const plan = async () => {
    setReplan(false);
    setTab("plan");
    setPlanned([]);
    let result = null;
    const { status } = await planner.run(
      "/ai/decompose",
      { mission_id: id, replace: true, stream: true },
      {
        onMeta: (event) => {
          if (event.planned) setPlanned((titles) => [...(titles || []), event.planned]);
          if (event.restarted) setPlanned([]);
          if (event.plan) result = event.plan;
        },
      },
    );
    if (status === "failed") return; // PlanProgress shows the reason and a retry
    await reload();
    setPlanned(null);
    planner.reset();
    if (result) toast.success(`Planned ${result.units.length} units in ${Math.max(...result.units.map((u) => u.wave || 1))} waves`);
  };

  const dispatch = async () => {
    setDispatching(true);
    try {
      const res = await api.post(`/missions/${id}/dispatch-wave`);
      await reload();
      setHandoff(res.data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDispatching(false);
    }
  };

  const saveSpec = async (text) => {
    try {
      await api.put(`/missions/${id}`, { spec: text });
    } catch (err) {
      toast.error(`${errorMessage(err)} Your edits are still here.`);
      return false;
    }
    await reload();
    toast.success("Spec saved");
    return true;
  };

  const rename = async (title) => {
    if (!title || title === mission.title) return;
    const previous = mission.title;
    const show = (t) => setData((d) => ({ ...d, mission: { ...d.mission, title: t } }));
    show(title);
    try {
      await api.put(`/missions/${id}`, { title });
      toast.success("Mission renamed");
    } catch (err) {
      show(previous);
      toast.error(errorMessage(err));
    }
  };

  const move = async (unit, status) => {
    const show = (s) => setData((d) => ({ ...d, units: d.units.map((u) => (u.id === unit.id ? { ...u, status: s } : u)) }));
    show(status);
    try {
      await api.patch(`/units/${unit.id}`, { status });
      if (status !== "todo" && unit.blocked_by?.length) {
        toast.warning(`${unit.key} moved, but it was waiting for ${unit.blocked_by.join(", ")}`);
      }
    } catch (err) {
      show(unit.status);
      toast.error(errorMessage(err));
    }
    await reload();
  };

  const exportHandoff = async () => {
    try {
      const res = await api.get(`/missions/${id}/handoff`, { responseType: "text" });
      download(`${slug(mission.title)}-handoff.md`, res.data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const duplicate = async () => {
    try {
      const { data: copy } = await api.post(`/missions/${id}/duplicate`);
      toast.success("Mission duplicated");
      navigate(`/app/missions/${copy.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/missions/${id}`);
      toast.success("Mission deleted");
      navigate("/app/missions", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (!mission) {
    return error ? (
      <>
        <LoadError message={error} onRetry={reload} />
        <Link className="btn-ghost mt-5" to="/app/missions">
          <ArrowLeft className="h-4 w-4" /> All missions
        </Link>
      </>
    ) : (
      <DetailSkeleton />
    );
  }

  const openUnit = (unit) => unit && setDrawer({ open: true, unit });
  const needsSpec = "Write the spec first";

  return (
    <div>
      <Link to="/app/missions" className="mb-5 inline-flex items-center gap-1.5 text-[14.5px] text-ink-3 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Missions
      </Link>

      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 max-w-3xl flex-1">
          <Title mission={mission} onSave={rename} />
          <p className="mt-2.5 text-[15.5px] leading-7 text-ink-2">{mission.description || mission.intent}</p>
          <div className="mt-3">
            <PhaseBadge phase={mission.phase} />
          </div>
        </div>
        <Menu
          items={[
            { label: "Settings", icon: SlidersHorizontal, onSelect: () => setDialog("settings") },
            { label: "Download handoff", icon: Download, onSelect: exportHandoff, disabled: !mission.spec, hint: needsSpec },
            { label: "Duplicate", icon: Copy, onSelect: duplicate },
            { label: "Publish as a blueprint", icon: Share2, onSelect: () => setDialog("publish"), disabled: !mission.spec, hint: needsSpec },
            { label: "Delete mission", icon: Trash2, onSelect: () => setDialog("delete"), danger: true },
          ]}
        />
      </div>

      <SegmentedTabs className="mb-6 mt-7" ariaLabel="Mission views" value={tab} onChange={setTab} items={TABS} />

      {tab === "spec" ? (
        <SpecPanel
          mission={mission}
          spec={spec}
          onWrite={writeSpec}
          onSave={saveSpec}
          onPlan={() => (units.length ? setReplan(true) : plan())}
          hasUnits={units.length > 0}
        />
      ) : planned ? (
        <PlanProgress titles={planned} streaming={planner.streaming} error={planner.error} onStop={planner.stop} onRetry={plan} />
      ) : !units.length ? (
        <EmptyState
          title={mission.spec ? "No plan yet" : "The plan comes from the spec"}
          body={
            mission.spec
              ? "Meridian splits the spec into units, groups them in waves that can run side by side, and gives each unit its own files and checks."
              : "Write the spec first. Then Meridian can split it into units."
          }
          action={
            <button type="button" className="btn-primary" onClick={mission.spec ? plan : writeSpec} disabled={spec.streaming}>
              {spec.streaming && <Spinner />} {mission.spec ? "Plan the work" : "Write the spec"}
            </button>
          }
        />
      ) : (
        <>
          <Progress
            mission={mission}
            units={units}
            dispatching={dispatching}
            onDispatch={dispatch}
            onAdd={() => setDrawer({ open: true, unit: null })}
          />
          <Collisions collisions={collisions} units={units} onSelect={openUnit} />
          {tab === "plan" ? (
            <WorkGraph units={units} criticalPath={data.critical_path} collisions={collisions} onSelect={openUnit} />
          ) : (
            <Board units={units} mission={mission} onMove={move} onSelect={openUnit} />
          )}
        </>
      )}

      <UnitDrawer
        open={drawer.open}
        unit={drawer.unit}
        mission={mission}
        units={units}
        onClose={() => setDrawer((d) => ({ ...d, open: false }))}
        onSaved={reload}
      />
      <SettingsDialog open={dialog === "settings"} mission={mission} onClose={() => setDialog(null)} onSaved={reload} />
      <PublishDialog open={dialog === "publish"} mission={mission} units={units} onClose={() => setDialog(null)} />
      <HandoffDialog result={handoff} missionTitle={mission.title} onClose={() => setHandoff(null)} />
      <Confirm
        open={replan}
        onOpenChange={setReplan}
        title="Plan again?"
        description="The new plan replaces all units in this mission, along with their status and review results."
        confirmLabel="Replace the plan"
        onConfirm={plan}
      />
      <Confirm
        open={dialog === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Delete this mission?"
        description="The spec and every unit are deleted for good. Your vault stays as it is."
        confirmLabel="Delete mission"
        onConfirm={remove}
      />
    </div>
  );
}

/** Keyed by id, so a stream or an open panel never carries over to another mission. */
export default function MissionDetail() {
  const { id } = useParams();
  return <Mission key={id} id={id} />;
}
