import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, FileDiff, GitMerge, RotateCcw, ShieldAlert, ShieldCheck, ShieldX, Square, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useStream } from "@/hooks/useStream";
import Markdown from "@/components/common/Markdown";
import { ErrorNote, PageHeader, Spinner } from "@/components/common/States";
import { STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SAMPLE_DIFF = `diff --git a/src/routes/export.ts b/src/routes/export.ts
--- a/src/routes/export.ts
+++ b/src/routes/export.ts
@@ -1,6 +1,18 @@
 import { Router } from "express";
+import { db } from "../db";
+const STRIPE_SECRET_KEY = "sk_live_DEMO_NOT_A_REAL_KEY";

 export const exportRouter = Router();
+
+exportRouter.get("/invoices.csv", async (req, res) => {
+  const from = req.query.from;
+  const rows = await db.query("SELECT * FROM invoices WHERE created_at > '" + from + "'");
+  console.log("exporting", rows.length);
+  res.type("text/csv").send(toCsv(rows));
+});
`;

const VERDICTS = {
  PASS: { icon: ShieldCheck, stamp: "border-go text-go", band: "bg-go", label: "Pass", note: "Every criterion met with evidence." },
  "NEEDS CHANGES": { icon: ShieldAlert, stamp: "border-caution-deep text-caution-deep", band: "bg-caution", label: "Needs changes", note: "Close, but not mergeable yet." },
  FAIL: { icon: ShieldX, stamp: "border-stop text-stop", band: "bg-stop", label: "Fail", note: "Blocking issues found." },
};

function parseVerdict(text) {
  const first = (text || "").split("\n")[0].toUpperCase();
  if (!first.startsWith("VERDICT")) return null;
  if (first.includes("NEEDS")) return "NEEDS CHANGES";
  if (first.includes("FAIL")) return "FAIL";
  if (first.includes("PASS")) return "PASS";
  return null;
}

function diffStats(diff) {
  const files = new Set();
  let add = 0;
  let del = 0;
  diff.split("\n").forEach((l) => {
    if (l.startsWith("+++ ")) files.add(l.replace(/^\+\+\+ (b\/)?/, ""));
    else if (l.startsWith("+")) add++;
    else if (l.startsWith("-") && !l.startsWith("---")) del++;
  });
  return { files: files.size, add, del };
}

export default function ReviewGate() {
  const [params] = useSearchParams();
  const review = useStream();
  const { data: missions } = useResource("/missions", { initial: [] });
  const [missionId, setMissionId] = useState(params.get("mission") || "");
  const [unitId, setUnitId] = useState(params.get("unit") || "");
  const { data: units, reload: reloadUnits } = useResource(missionId ? `/units?mission_id=${missionId}` : null, { initial: [], skip: !missionId });
  const [criteria, setCriteria] = useState("");
  const [diff, setDiff] = useState("");

  const unit = units.find((u) => u.id === unitId);
  useEffect(() => {
    if (unit) setCriteria(unit.acceptance.map((a) => `- ${a}`).join("\n"));
  }, [unit]);

  const stats = useMemo(() => diffStats(diff), [diff]);
  const body = review.output.split("\n").slice(1).join("\n").trim();
  const verdict = parseVerdict(review.output);
  const v = verdict && VERDICTS[verdict];

  const run = () => review.run("/ai/review", { diff, criteria, unit_id: unitId || null }).then(() => unitId && reloadUnits());

  const setUnitStatus = async (status) => {
    try {
      await api.patch(`/units/${unit.id}`, { status });
      toast.success(status === "done" ? `${unit.key} marked merged` : `${unit.key} sent back to running`);
      reloadUnits();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const criteriaCount = criteria.split("\n").filter((l) => l.trim()).length;

  return (
    <div>
      <PageHeader
        eyebrow="Review gate · checkpoint"
        title="Nothing merges on an agent's word"
        description="Paste the diff an agent produced. The gate checks every acceptance criterion against evidence, then looks for bugs, security issues and missing tests."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="sheet min-w-0">
          <div className="sheet-head bg-paper-100">
            <span className="label text-ink">Submission</span>
            <span className="label">{unit ? unit.key : "ad hoc"}</span>
          </div>
          <div className="space-y-5 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label mb-1.5 block">Mission</span>
                <select
                  value={missionId}
                  onChange={(e) => {
                    setMissionId(e.target.value);
                    setUnitId("");
                  }}
                  className="field"
                >
                  <option value="">Ad-hoc review</option>
                  {missions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Unit</span>
                <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!missionId} className="field disabled:opacity-40">
                  <option value="">{missionId ? "Choose a unit" : "Pick a mission first"}</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.key} · {u.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 flex justify-between">
                <span className="label">Acceptance criteria</span>
                <span className="font-mono text-[11px] text-ink-3">{criteriaCount} lines</span>
              </span>
              <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder="- Export respects the date filter&#10;- Unauthenticated requests return 401" className="field leading-6" />
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label">Diff or agent output</span>
                <div className="flex items-center gap-3">
                  {diff && (
                    <span className="font-mono text-[11px] text-ink-3">
                      {stats.files} files <span className="text-go">+{stats.add}</span> <span className="text-stop">-{stats.del}</span>
                    </span>
                  )}
                  {!diff && (
                    <button className="font-mono text-[11px] uppercase tracking-wider text-ink underline decoration-sig decoration-2 underline-offset-4 hover:text-sig-deep" onClick={() => setDiff(SAMPLE_DIFF)}>
                      Load a sample diff
                    </button>
                  )}
                </div>
              </div>
              <textarea
                value={diff}
                onChange={(e) => setDiff(e.target.value)}
                rows={16}
                spellCheck={false}
                placeholder="git diff main...agent/branch | pbcopy, then paste here"
                className="field bg-ink font-mono text-[12px] leading-5 text-paper-100 placeholder:text-ink-3 focus:border-ink"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-ink bg-paper-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] text-ink-3">Don't paste real secrets. Diffs are sent to the configured model.</p>
            {review.streaming ? (
              <button className="btn-ghost" onClick={review.stop}>
                <Square className="h-4 w-4" /> Stop
              </button>
            ) : (
              <button className="btn-signal" disabled={!diff.trim()} onClick={run}>
                <ShieldCheck className="h-4 w-4" /> Run review
              </button>
            )}
          </div>
        </div>

        <div className="sheet relative min-h-[560px] min-w-0">
          <AnimatePresence mode="wait">
            {!review.output && !review.streaming && !review.error ? (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid-paper grid h-full min-h-[560px] place-items-center px-8 text-center">
                <div>
                  <div className="mx-auto grid h-28 w-28 rotate-[-6deg] place-items-center border-[3px] border-dashed border-ink-4">
                    <FileDiff className="h-9 w-9 text-ink-4" />
                  </div>
                  <p className="title mt-7 text-[28px] text-ink">Waiting for a diff</p>
                  <p className="mx-auto mt-2 max-w-xs text-sm text-ink-2">You get a verdict, criterion-by-criterion evidence, findings with fixes, and tests to add.</p>
                </div>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className={cn("h-2", v ? v.band : "hatch bg-paper-300")} />
                <div className="relative border-b border-ink px-6 py-5">
                  <div className="label mb-1">Gate verdict{unit ? ` · ${unit.key}` : ""}</div>
                  {v ? (
                    <div className="flex items-center gap-5">
                      <motion.div
                        initial={{ scale: 1.6, rotate: -14, opacity: 0 }}
                        animate={{ scale: 1, rotate: -5, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 380, damping: 16 }}
                        className={cn("flex items-center gap-2 border-[3px] px-3 py-1.5", v.stamp)}
                      >
                        <v.icon className="h-6 w-6" />
                        <span className="display text-[34px]">{v.label}</span>
                      </motion.div>
                      <div className="min-w-0 text-[13px] leading-5 text-ink-2">{review.output.split("\n")[1] || v.note}</div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 font-mono text-[12.5px] text-ink-2">
                      <Spinner className="h-4 w-4 text-sig" /> Reviewing against {criteriaCount || "no"} criteria…
                    </div>
                  )}
                  {unit && verdict && !review.streaming && (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {verdict === "PASS" ? (
                        <button className="btn-primary btn-sm" onClick={() => setUnitStatus("done")} disabled={unit.status === "done"}>
                          <GitMerge className="h-3.5 w-3.5" /> {unit.status === "done" ? "Merged" : `Mark ${unit.key} merged`}
                        </button>
                      ) : (
                        <button className="btn-ghost btn-sm" onClick={() => setUnitStatus("in_progress")}>
                          <RotateCcw className="h-3.5 w-3.5" /> Send {unit.key} back to its agent
                        </button>
                      )}
                      <span className="chip">
                        {unit.status === "done" ? <CircleCheck className="h-3 w-3 text-go" /> : <TriangleAlert className="h-3 w-3" />} {unit.key} · {STATUS[unit.status]?.label || unit.status}
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-6 py-4 md:px-8">
                  <ErrorNote>{review.error}</ErrorNote>
                  <Markdown streaming={review.streaming}>{verdict ? body : review.output}</Markdown>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
