import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Copy, Square } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { buildUnitSampleDiff, SAMPLE_DIFFS } from "@/lib/sampleDiffs";
import { useResource } from "@/hooks/useResource";
import { useStream } from "@/hooks/useStream";
import Markdown from "@/components/common/Markdown";
import { Field } from "@/components/common/Filters";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { cn } from "@/lib/utils";

const VERDICTS = {
  PASS: { label: "Pass", cls: "bg-go text-white" },
  "NEEDS CHANGES": { label: "Needs changes", cls: "bg-caution-tint text-ink" },
  FAIL: { label: "Fail", cls: "bg-stop text-white" },
};

const OUTCOME = {
  merged: (key) => `${key} is now done.`,
  awaiting_signoff: (key) => `${key} is waiting for your approval.`,
  returned: (key) => `${key} went back to its agent.`,
};

/** Splits "VERDICT: X", the one-line summary under it, and the findings. */
function parseReview(text) {
  const lines = (text || "").split("\n");
  const first = lines[0].toUpperCase();
  const complete = lines.length > 1;
  let verdict = null;
  if (complete && first.startsWith("VERDICT")) {
    verdict = first.includes("NEEDS") ? "NEEDS CHANGES" : first.includes("FAIL") ? "FAIL" : first.includes("PASS") ? "PASS" : null;
  }
  if (!verdict) return { verdict: null, summary: "", body: first.startsWith("VERDICT") ? "" : text };
  const at = lines.findIndex((l, i) => i > 0 && l.trim() && !l.trim().startsWith("#"));
  return {
    verdict,
    summary: at > 0 ? lines[at].trim() : "",
    body: (at > 0 ? lines.slice(at + 1) : lines.slice(1)).join("\n").trim(),
  };
}

function diffStats(diff) {
  const files = new Set();
  let add = 0;
  let del = 0;
  diff.split("\n").forEach((l) => {
    if (l.startsWith("+++ ")) files.add(l);
    else if (l.startsWith("+")) add += 1;
    else if (l.startsWith("-") && !l.startsWith("---")) del += 1;
  });
  return { files: files.size, add, del };
}

function DiffView({ diff }) {
  return (
    <pre className="h-[340px] overflow-auto rounded-xl border border-line-strong bg-white py-3 font-mono text-[13px] leading-6">
      {diff.split("\n").map((line, i) => {
        const meta = /^(diff |\+\+\+|---|@@)/.test(line);
        return (
          <div
            key={i}
            className={cn(
              "min-w-max px-4",
              meta ? "text-ink-3" : line.startsWith("+") ? "bg-go-tint text-ink" : line.startsWith("-") ? "bg-stop-tint text-ink" : "text-ink-2",
            )}
          >
            {line || " "}
          </div>
        );
      })}
    </pre>
  );
}

function Result({ review, unit, outcome, onApprove, approving, stopped }) {
  const { verdict, summary, body } = parseReview(review.output);
  const v = VERDICTS[verdict];

  if (review.error) return <ErrorNote>{review.error} Nothing was saved.</ErrorNote>;
  if (!review.output && !review.streaming) {
    return (
      <div className="rounded-xl bg-[#EDF2EE] px-7 py-10">
        <p className="title text-[26px] text-ink">{stopped ? "Review stopped" : "The verdict appears here"}</p>
        <p className="mt-2 max-w-sm text-[15px] leading-7 text-ink-2">
          {stopped ? "Nothing was saved." : "Every criterion is checked against the diff and answered with pass, needs changes or fail."}
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-card" aria-busy={review.streaming}>
      {v ? (
        <div className={cn("px-7 py-6", v.cls)}>
          <p className="title text-[34px]">{v.label}</p>
          {summary && <p className="mt-1 text-[15px] leading-6">{summary}</p>}
        </div>
      ) : (
        <p className="flex items-center gap-3 px-7 pt-7 text-[15.5px] font-medium text-ink" role="status">
          <Spinner className="h-5 w-5" /> Checking the diff
        </p>
      )}
      <div className="px-7 py-6">
        {body ? (
          <Markdown streaming={review.streaming}>{body}</Markdown>
        ) : (
          <div className="space-y-3" aria-hidden="true">
            <div className="skeleton h-5 w-11/12" />
            <div className="skeleton h-5 w-4/5" />
            <div className="skeleton h-5 w-2/3" />
          </div>
        )}
      </div>
      {!review.streaming && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-7 py-4">
          {outcome && <p className="mr-auto text-[14.5px] font-medium text-ink">{OUTCOME[outcome.action]?.(unit?.key) || outcome.reason}</p>}
          <button type="button" className="btn-ghost" onClick={() => copyText(review.output, "Review copied")}>
            <Copy className="h-4 w-4" /> Copy review
          </button>
          {outcome?.action === "awaiting_signoff" && (
            <button type="button" className="btn-primary" onClick={onApprove} disabled={approving}>
              {approving ? <Spinner /> : <Check className="h-4 w-4" />} Mark {unit?.key} done
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReviewGate() {
  const [params, setParams] = useSearchParams();
  const missionId = params.get("mission") || "";
  const unitId = params.get("unit") || "";
  const review = useStream();
  const { data: missions, error: missionsError, reload: reloadMissions } = useResource("/missions", { initial: [] });
  const { data: units, loading: unitsLoading, reload: reloadUnits } = useResource(missionId ? `/units?mission_id=${missionId}` : null, { initial: [] });
  const [criteria, setCriteria] = useState("");
  const [diff, setDiff] = useState("");
  const [preview, setPreview] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [approving, setApproving] = useState(false);
  const [stopped, setStopped] = useState(false);
  const filledFor = useRef("");

  const unit = units.find((u) => u.id === unitId);
  useEffect(() => {
    if (!unit || filledFor.current === unit.id) return;
    filledFor.current = unit.id;
    setCriteria(unit.acceptance.map((a) => `- ${a}`).join("\n"));
  }, [unit]);

  const stats = useMemo(() => diffStats(diff), [diff]);

  const clearResult = () => {
    review.reset();
    setOutcome(null);
    setStopped(false);
  };
  const choose = (mission, nextUnit = "") => {
    clearResult();
    filledFor.current = "";
    if (!nextUnit) setCriteria("");
    setParams({ ...(mission && { mission }), ...(nextUnit && { unit: nextUnit }) }, { replace: true });
  };
  const fillSample = (key) => {
    clearResult();
    setDiff(unit ? buildUnitSampleDiff(unit, key === "pass") : SAMPLE_DIFFS[key].diff);
    if (!unit) setCriteria(SAMPLE_DIFFS[key].criteria);
  };

  const run = async () => {
    setOutcome(null);
    setStopped(false);
    setPreview(true);
    const { status } = await review.run("/ai/review", { diff, criteria, unit_id: unitId || null });
    if (status === "stopped") {
      review.reset();
      setStopped(true);
      return;
    }
    if (status !== "done" || !unitId) return;
    // The server moves the unit by the mission's approval rule: read it back.
    const fresh = await reloadUnits();
    setOutcome(fresh?.find((u) => u.id === unitId)?.review?.policy || null);
  };

  const approve = async () => {
    setApproving(true);
    try {
      await api.patch(`/units/${unitId}`, { status: "done" });
      await reloadUnits();
      setOutcome({ action: "merged" });
      toast.success(`${unit.key} marked done`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setApproving(false);
    }
  };

  const samples = unit ? [["pass", "Good"], ["fail", "Unsafe"]] : Object.entries(SAMPLE_DIFFS).map(([k, s]) => [k, s.label]);

  return (
    <div>
      <PageHeader title="Review" description="Paste an agent's diff. Meridian checks it against the criteria and tells you what is missing." />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <div className="min-w-0 space-y-6">
          {missionsError && !missions.length && (
            <ErrorNote>
              Your missions didn&apos;t load, so only a loose diff can be reviewed.{" "}
              <button type="button" onClick={reloadMissions} className="font-medium underline underline-offset-4">
                Try again
              </button>
            </ErrorNote>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mission">
              <select value={missionId} onChange={(e) => choose(e.target.value)} className="field" disabled={review.streaming}>
                <option value="">None, just this diff</option>
                {missions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Unit">
              <select value={unitId} onChange={(e) => choose(missionId, e.target.value)} className="field" disabled={!missionId || review.streaming}>
                <option value="">{!missionId ? "Choose a mission first" : unitsLoading && !units.length ? "Loading units" : units.length ? "Choose a unit" : "This mission has no units"}</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.key} {u.title}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Done when" hint={unit ? `From ${unit.key}. Changes here apply to this review only.` : "One criterion per line."}>
            <textarea
              value={criteria}
              onChange={(e) => setCriteria(e.target.value)}
              rows={4}
              maxLength={8000}
              placeholder="- Signed-out requests get a 401"
              className="field leading-6"
            />
          </Field>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label htmlFor="review-diff" className="text-[14px] font-semibold text-ink">
                Diff
              </label>
              {diff && (
                <button type="button" className="text-[14px] font-medium text-ink underline underline-offset-4" onClick={() => setPreview((p) => !p)}>
                  {preview ? "Edit" : "Preview"}
                </button>
              )}
            </div>
            {preview && diff ? (
              <DiffView diff={diff} />
            ) : (
              <textarea
                id="review-diff"
                value={diff}
                onChange={(e) => setDiff(e.target.value)}
                maxLength={120_000}
                spellCheck={false}
                placeholder="Paste the output of git diff"
                className="field h-[340px] resize-y font-mono text-[13px] leading-6"
              />
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[14px] text-ink-3">
              <span>Try a sample:</span>
              {samples.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  disabled={review.streaming}
                  onClick={() => fillSample(key)}
                  className="rounded-full border border-line-strong bg-white px-3 py-1 font-medium text-ink hover:border-ink/40 disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
              {stats.files > 0 && (
                <span className="num ml-auto">
                  {stats.files} {stats.files === 1 ? "file" : "files"}, <span className="text-go">+{stats.add}</span> <span className="text-stop">-{stats.del}</span>
                </span>
              )}
            </div>
          </div>

          {review.streaming ? (
            <button type="button" className="btn-ghost h-12 px-7 text-[15px]" onClick={review.stop}>
              <Square className="h-4 w-4" /> Stop
            </button>
          ) : (
            <button type="button" className="btn-primary h-12 px-7 text-[15px]" onClick={run} disabled={!diff.trim() || Boolean(missionId && !unitId)}>
              Review this diff
            </button>
          )}
          {missionId && !unitId && diff && <p className="text-[14px] text-ink-3">Choose a unit, or set the mission to none.</p>}
        </div>

        <div className="min-w-0 xl:sticky xl:top-8 xl:self-start">
          <Result review={review} unit={unit} outcome={outcome} onApprove={approve} approving={approving} stopped={stopped} />
        </div>
      </div>
    </div>
  );
}
