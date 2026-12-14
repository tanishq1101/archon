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
  PASS: { icon: ShieldCheck, cls: "text-ion", bg: "from-ion/20", label: "Pass", note: "Every criterion met with evidence." },
  "NEEDS CHANGES": { icon: ShieldAlert, cls: "text-amber", bg: "from-amber/20", label: "Needs changes", note: "Close, but not mergeable yet." },
  FAIL: { icon: ShieldX, cls: "text-ember", bg: "from-ember/25", label: "Fail", note: "Blocking issues found." },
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

  return (
    <div>
      <PageHeader
        eyebrow="Review gate"
        title="Nothing merges on an agent's word"
        description="Paste the diff an agent produced. The gate checks every acceptance criterion against evidence, then looks for bugs, security issues and missing tests."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <div className="panel space-y-5 p-6">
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
                <option value="" className="bg-ink-900">Ad-hoc review</option>
                {missions.map((m) => (
                  <option key={m.id} value={m.id} className="bg-ink-900">{m.title}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Unit</span>
              <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!missionId} className="field disabled:opacity-40">
                <option value="" className="bg-ink-900">{missionId ? "Choose a unit" : "Pick a mission first"}</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id} className="bg-ink-900">{u.key} · {u.title}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label mb-1.5 block">Acceptance criteria</span>
            <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder="- Export respects the date filter&#10;- Unauthenticated requests return 401" className="field leading-6" />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="label">Diff or agent output</span>
              <div className="flex items-center gap-3">
                {diff && (
                  <span className="font-mono text-[11px] text-fog-4">
                    {stats.files} files <span className="text-ion">+{stats.add}</span> <span className="text-ember">-{stats.del}</span>
                  </span>
                )}
                {!diff && (
                  <button className="text-xs text-ember-soft hover:text-ember" onClick={() => setDiff(SAMPLE_DIFF)}>
                    Load a sample diff
                  </button>
                )}
              </div>
            </div>
            <textarea value={diff} onChange={(e) => setDiff(e.target.value)} rows={16} spellCheck={false} placeholder="git diff main...agent/branch | pbcopy, then paste here" className="field font-mono text-[12px] leading-5" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-fog-4">Don't paste real secrets. Diffs are sent to the configured model.</p>
            {review.streaming ? (
              <button className="btn-ghost" onClick={review.stop}>
                <Square className="h-4 w-4" /> Stop
              </button>
            ) : (
              <button className="btn-primary" disabled={!diff.trim()} onClick={run}>
                <ShieldCheck className="h-4 w-4" /> Run review
              </button>
            )}
          </div>
        </div>

        <div className="panel relative min-h-[560px] overflow-hidden">
          <AnimatePresence mode="wait">
            {!review.output && !review.streaming && !review.error ? (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full min-h-[560px] place-items-center px-8 text-center">
                <div>
                  <div className="relative mx-auto h-24 w-24">
                    <span className="absolute inset-0 animate-pulse-ring rounded-3xl border border-white/10" />
                    <span className="absolute inset-0 grid place-items-center rounded-3xl border border-white/10 bg-ink-850">
                      <FileDiff className="h-9 w-9 text-fog-4" />
                    </span>
                  </div>
                  <p className="mt-6 font-medium text-fog">Waiting for a diff</p>
                  <p className="mx-auto mt-1 max-w-xs text-sm text-fog-3">You get a verdict, criterion-by-criterion evidence, findings with fixes and tests to add.</p>
                </div>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className={cn("relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b to-transparent px-6 py-6", v ? v.bg : "from-white/[0.03]")}>
                  {v ? (
                    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="flex items-center gap-4">
                      <span className={cn("grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-ink-950/60", v.cls)}>
                        <v.icon className="h-7 w-7" />
                      </span>
                      <div>
                        <div className="label">Verdict</div>
                        <div className={cn("text-2xl font-semibold", v.cls)}>{v.label}</div>
                        <div className="text-xs text-fog-3">{review.output.split("\n")[1] || v.note}</div>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="flex items-center gap-3 text-sm text-fog-3">
                      <Spinner className="h-4 w-4 text-ember" /> Reviewing against {criteria.split("\n").filter((l) => l.trim()).length || "no"} criteria…
                    </div>
                  )}
                  {unit && verdict && !review.streaming && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {verdict === "PASS" ? (
                        <button className="btn-primary py-2 text-xs" onClick={() => setUnitStatus("done")} disabled={unit.status === "done"}>
                          <GitMerge className="h-3.5 w-3.5" /> {unit.status === "done" ? "Merged" : `Mark ${unit.key} merged`}
                        </button>
                      ) : (
                        <button className="btn-ghost py-2 text-xs" onClick={() => setUnitStatus("in_progress")}>
                          <RotateCcw className="h-3.5 w-3.5" /> Send {unit.key} back to its agent
                        </button>
                      )}
                      <span className="chip">
                        {unit.status === "done" ? <CircleCheck className="h-3 w-3 text-ion" /> : <TriangleAlert className="h-3 w-3" />} {unit.key} · {STATUS[unit.status]?.label || unit.status}
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-6 py-4">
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
