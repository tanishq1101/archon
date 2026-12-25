import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { prefetch } from "@/lib/cache";
import { useResource } from "@/hooks/useResource";
import { timeAgo } from "@/lib/format";
import { DashboardSkeleton } from "@/components/common/Loaders";
import { Meter } from "@/components/common/Numbers";
import { EmptyState, ErrorNote, LoadError, Spinner } from "@/components/common/States";
import { RiskBadge } from "@/components/common/Badges";
import { PHASES } from "@/lib/constants";

const GROUPS = [
  { id: "needs_fix", title: "Needs fixes" },
  { id: "in_review", title: "Ready for your review" },
  { id: "ready", title: "Ready to start" },
];

function StartMission() {
  const navigate = useNavigate();
  const [intent, setIntent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ready = intent.trim().length >= 12;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post("/missions", { intent: intent.trim() });
      navigate(`/app/missions/${data.id}?compile=1`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl bg-[#DCE5DE] p-6 sm:p-9">
      <label htmlFor="start-goal" className="title block text-[32px] text-ink sm:text-[42px]">
        What do you want to build?
      </label>
      <textarea
        id="start-goal"
        value={intent}
        onChange={(e) => setIntent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
        }}
        maxLength={6000}
        rows={3}
        placeholder="Let customers export their invoices as CSV, filtered by date."
        className="field mt-5 border-transparent text-[16px] leading-7"
      />
      {error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary h-12 px-7 text-[15px]" disabled={!ready || busy}>
          {busy && <Spinner />} Write the spec
        </button>
        <button type="button" className="btn-quiet h-12 text-[15px]" onClick={() => navigate("/app/missions/new", { state: { intent } })}>
          Add constraints and stack
        </button>
      </div>
    </form>
  );
}

function UnitRow({ item, group, busy, onSet }) {
  const waiting = busy === item.id;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-5 py-4">
      <div className="min-w-0 flex-1 basis-60">
        <Link to={`/app/missions/${item.mission_id}`} className="block text-[15px] font-semibold leading-snug text-ink hover:underline">
          {item.title}
        </Link>
        <p className="mt-0.5 truncate text-[13.5px] text-ink-3">{item.mission_title}</p>
      </div>
      <RiskBadge risk={item.risk} />
      <div className="flex gap-2">
        {group === "ready" ? (
          <button type="button" className="btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => onSet(item, "in_progress")}>
            {waiting && <Spinner />} Start
          </button>
        ) : (
          <>
            {group === "in_review" && (
              <button type="button" className="btn-quiet btn-sm" disabled={Boolean(busy)} onClick={() => onSet(item, "done")}>
                {waiting && <Spinner />} Mark done
              </button>
            )}
            <Link to={`/app/review?mission=${item.mission_id}&unit=${item.id}`} className="btn-ghost btn-sm">
              {group === "needs_fix" ? "Review again" : "Review"}
            </Link>
          </>
        )}
      </div>
    </li>
  );
}

export default function CommandCenter() {
  const navigate = useNavigate();
  const { data: stats, loading, error, reload } = useResource("/stats");
  const [busy, setBusy] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const setStatus = async (item, status) => {
    setBusy(item.id);
    try {
      await api.patch(`/units/${item.id}`, { status });
      await reload();
      toast.success(status === "done" ? `${item.key} marked done` : `${item.key} started`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const seed = async () => {
    setSeeding(true);
    try {
      const { data } = await api.post("/stats/seed-demo?preset=all");
      toast.success("Sample missions loaded");
      navigate(`/app/missions/${data.mission_id}`);
    } catch (err) {
      toast.error(errorMessage(err));
      setSeeding(false);
    }
  };

  if (!stats) return error ? <LoadError message={error} onRetry={reload} /> : loading && <DashboardSkeleton />;

  const groups = GROUPS.map((g) => ({ ...g, items: stats.attention?.[g.id] || [] })).filter((g) => g.items.length);

  return (
    <div>
      <h1 className="sr-only">Home</h1>
      <StartMission />
      <div className="h-12" />

      {!stats.missions ? (
        <EmptyState
          title="No missions yet"
          body="Describe a goal above, or look around with sample missions first. You can delete them at any time."
          action={
            <button type="button" className="btn-ghost" onClick={seed} disabled={seeding}>
              {seeding && <Spinner />} Load sample missions
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section>
            <h2 className="title mb-5 text-[28px] text-ink">Needs you</h2>
            {groups.length ? (
              <div className="space-y-7">
                {groups.map((g) => (
                  <div key={g.id}>
                    <h3 className="mb-2.5 text-[15px] font-semibold text-ink-2">{g.title}</h3>
                    <ul className="divide-y divide-line rounded-xl border border-line bg-white">
                      {g.items.map((item) => (
                        <UnitRow key={item.id} item={item} group={g.id} busy={busy} onSet={setStatus} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[15px] leading-7 text-ink-2">Nothing is waiting for you. Units show up here when they can start or need a review.</p>
            )}
          </section>

          <section>
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <h2 className="title text-[28px] text-ink">Recent missions</h2>
              <Link to="/app/missions" className="text-[14.5px] font-medium text-ink underline underline-offset-4">
                See all
              </Link>
            </div>
            <ul className="space-y-2.5">
              {stats.recent_missions.slice(0, 4).map((m) => (
                <li key={m.id}>
                  <Link
                    to={`/app/missions/${m.id}`}
                    onMouseEnter={() => prefetch(`/missions/${m.id}`)}
                    className="group block rounded-xl border border-line bg-white px-5 py-4 hover:border-ink/30"
                  >
                    <span className="flex items-start justify-between gap-3 text-[15px] font-semibold leading-snug text-ink">
                      {m.title}
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-4 group-hover:text-ink" />
                    </span>
                    {m.progress.total > 0 ? (
                      <span className="mt-3 flex items-center gap-3 text-[13.5px] text-ink-3">
                        <Meter percent={m.progress.percent} className="flex-1" />
                        <span className="num shrink-0">
                          {m.progress.done} of {m.progress.total} done
                        </span>
                      </span>
                    ) : (
                      <span className="mt-1 block text-[13.5px] text-ink-3">{PHASES[m.phase]?.label}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            {stats.activity?.length > 0 && (
              <details className="mt-6 text-[14.5px]">
                <summary className="cursor-pointer font-medium text-ink-2">Latest activity</summary>
                <ul className="mt-3 space-y-2.5">
                  {stats.activity.slice(0, 6).map((a, i) => (
                    <li key={i} className="flex justify-between gap-4 text-ink-2">
                      <span className="min-w-0">{a.text}</span>
                      <span className="shrink-0 text-ink-3">{timeAgo(a.at)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
