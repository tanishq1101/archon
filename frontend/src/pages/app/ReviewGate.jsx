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
  PASS: { icon: ShieldCheck, stamp: "border-go bg-go-tint text-go", band: "bg-go", label: "Pass", note: "Every criterion met with evidence." },
  "NEEDS CHANGES": { icon: ShieldAlert, stamp: "border-caution bg-caution-tint text-caution-deep", band: "bg-caution", label: "Needs Changes", note: "Close, but requires targeted remediation." },
  FAIL: { icon: ShieldX, stamp: "border-stop bg-stop-tint text-stop", band: "bg-stop", label: "Fail", note: "Blocking security or correctness defects detected." },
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
      toast.success(status === "done" ? `${unit.key} marked verified` : `${unit.key} returned to active`);
      reloadUnits();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const criteriaCount = criteria.split("\n").filter((l) => l.trim()).length;

  return (
    <div>
      <PageHeader
        eyebrow="Review Gate · Deterministic Verification"
        title="Nothing merges on an agent's word"
        description="Submit any agent diff or branch output. Archon audits acceptance criteria against evidence and flags security leaks, injection risks, and missing tests."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="sheet min-w-0 overflow-hidden">
          <div className="sheet-head bg-paper-100/70">
            <span className="label text-ink">Diff Submission</span>
            <span className="chip">{unit ? unit.key : "Ad-Hoc Audit"}</span>
          </div>
          <div className="space-y-5 p-6">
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
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Work Unit</span>
                <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!missionId} className="field disabled:opacity-40">
                  <option value="">{missionId ? "Choose a unit" : "Select a mission first"}</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>{u.key} · {u.title}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 flex justify-between">
                <span className="label">Acceptance Criteria</span>
                <span className="font-mono text-[11px] text-ink-3">{criteriaCount} checks</span>
              </span>
              <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder="- Export respects the date filter&#10;- Unauthenticated requests return 401" className="field leading-6" />
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label">Diff or Agent Output</span>
                <div className="flex items-center gap-3">
                  {diff && (
                    <span className="font-mono text-[11px] text-ink-3">
                      {stats.files} files <span className="text-go">+{stats.add}</span> <span className="text-stop">-{stats.del}</span>
                    </span>
                  )}
                  {!diff && (
                    <button
                      type="button"
                      className="font-mono text-[11px] uppercase tracking-wider text-sig-deep underline underline-offset-4 hover:text-ink"
                      onClick={() => setDiff(SAMPLE_DIFF)}
                    >
                      Load sample diff
                    </button>
                  )}
                </div>
              </div>
              <textarea
                value={diff}
                onChange={(e) => setDiff(e.target.value)}
                rows={15}
                spellCheck={false}
                placeholder="git diff main...agent/branch | pbcopy, then paste here"
                className="field bg-forest font-mono text-[12px] leading-5 text-paper-100 placeholder:text-paper-300/50 focus:border-sig"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-line bg-paper-100/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] text-ink-3">Sanitize real credentials before pasting diffs.</p>
            {review.streaming ? (
              <button className="btn-ghost" onClick={review.stop}>
                <Square className="h-4 w-4" /> Stop
              </button>
            ) : (
              <button className="btn-signal" disabled={!diff.trim()} onClick={run}>
                <ShieldCheck className="h-4 w-4" /> Run Review Gate
              </button>
            )}
          </div>
        </div>

        <div className="sheet relative min-h-[580px] min-w-0 overflow-hidden">
          <AnimatePresence mode="wait">
            {!review.output && !review.streaming && !review.error ? (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full min-h-[580px] flex-col">
                <div className="relative h-52 overflow-hidden bg-forest-deep">
                  <img src="/images/blueprint-security.jpg" alt="Review Gate" className="h-full w-full object-cover opacity-85" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-6 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
                    Automated Audit Engine · Ready
                  </span>
                </div>
                <div className="grid flex-1 place-items-center px-8 py-12 text-center">
                  <div>
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-paper-100 text-forest">
                      <FileDiff className="h-6 w-6" />
                    </div>
                    <p className="title mt-5 text-[30px] text-ink">Awaiting a diff</p>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-3">
                      Receive a stamped verdict, criterion-by-criterion evidence, concrete security findings, and recommended test coverage.
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className={cn("h-2", v ? v.band : "bg-paper-200")} />
                <div className="relative border-b border-line px-6 py-5">
                  <div className="label mb-2">Gate Verdict{unit ? ` · ${unit.key}` : ""}</div>
                  {v ? (
                    <div className="flex flex-wrap items-center gap-4">
                      <motion.div
                        initial={{ scale: 1.2, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 320, damping: 20 }}
                        className={cn("inline-flex items-center gap-2 rounded-2xl border px-4 py-2", v.stamp)}
                      >
                        <v.icon className="h-5 w-5" />
                        <span className="font-serif text-[26px] font-medium leading-none">{v.label}</span>
                      </motion.div>
                      <div className="min-w-0 flex-1 text-[13.5px] leading-6 text-ink-2">{review.output.split("\n")[1] || v.note}</div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 font-mono text-[12.5px] text-ink-2">
                      <Spinner className="h-4 w-4 text-sig" /> Auditing against {criteriaCount || "default"} criteria…
                    </div>
                  )}
                  {unit && verdict && !review.streaming && (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {verdict === "PASS" ? (
                        <button className="btn-primary btn-sm" onClick={() => setUnitStatus("done")} disabled={unit.status === "done"}>
                          <GitMerge className="h-3.5 w-3.5" /> {unit.status === "done" ? "Verified" : `Mark ${unit.key} Verified`}
                        </button>
                      ) : (
                        <button className="btn-ghost btn-sm" onClick={() => setUnitStatus("in_progress")}>
                          <RotateCcw className="h-3.5 w-3.5" /> Return {unit.key} to Agent
                        </button>
                      )}
                      <span className="chip">
                        {unit.status === "done" ? <CircleCheck className="h-3 w-3 text-go" /> : <TriangleAlert className="h-3 w-3" />} {unit.key} · {STATUS[unit.status]?.label || unit.status}
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-6 py-5 md:px-8">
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
