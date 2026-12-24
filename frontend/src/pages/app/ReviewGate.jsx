import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CircleCheck,
  Code2,
  Copy,
  Eye,
  FileDiff,
  GitMerge,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Square,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useStream } from "@/hooks/useStream";
import Markdown from "@/components/common/Markdown";
import { AuditScanLoader } from "@/components/common/Loaders";
import { ErrorNote, PageHeader } from "@/components/common/States";
import { STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SAMPLE_DIFFS = {
  pass: {
    label: "Passing (Scoped + Tested)",
    criteria: "- Export respects the date filter\n- Unauthenticated requests return 401\n- Parameterized SQL query with unit test coverage",
    diff: `diff --git a/src/routes/exports.py b/src/routes/exports.py
--- a/src/routes/exports.py
+++ b/src/routes/exports.py
@@ -1,4 +1,18 @@
+from fastapi import APIRouter, Depends, HTTPException
+from src.auth import require_tenant_user
+from src.db import fetch_invoices
+
+router = APIRouter()
+
+@router.get("/api/invoices/export")
+async def export_invoices(date_from: str, date_to: str, user=Depends(require_tenant_user)):
+    if not user:
+        raise HTTPException(status_code=401, detail="Unauthorized")
+    rows = await fetch_invoices(tenant_id=user.tenant_id, date_from=date_from, date_to=date_to)
+    return {"count": len(rows), "rows": rows}
diff --git a/tests/test_exports.py b/tests/test_exports.py
--- a/tests/test_exports.py
+++ b/tests/test_exports.py
@@ -0,0 +1,10 @@
+def test_export_requires_auth(client):
+    resp = client.get("/api/invoices/export?date_from=2026-01-01&date_to=2026-12-31")
+    assert resp.status_code == 401
+
+def test_export_respects_date_filter(authed_client):
+    resp = authed_client.get("/api/invoices/export?date_from=2026-01-01&date_to=2026-06-30")
+    assert resp.status_code == 200
`,
  },
  changes: {
    label: "Needs Changes (Swallowed Error + No Tests)",
    criteria: "- Export endpoint filters by ISO date range\n- Errors are handled and logged cleanly",
    diff: `diff --git a/src/routes/export.ts b/src/routes/export.ts
--- a/src/routes/export.ts
+++ b/src/routes/export.ts
@@ -1,6 +1,15 @@
 import { Router } from "express";
+import { db } from "../db";

 export const exportRouter = Router();
+
+exportRouter.get("/invoices.csv", async (req, res) => {
+  try {
+    const rows = await db.query("SELECT id, amount_cents FROM invoices WHERE created_at >= $1", [req.query.from]);
+    // TODO: validate ISO date format
+    res.type("text/csv").send(toCsv(rows));
+  } catch (e) {}
+});
`,
  },
  fail: {
    label: "Failing (Leaked Secret + SQLi)",
    criteria: "- Export respects the date filter\n- Unauthenticated requests return 401\n- No raw SQL concatenation or leaked secrets",
    diff: `diff --git a/src/routes/export.ts b/src/routes/export.ts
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
`,
  },
};

function buildUnitSampleDiff(unit, passing = true) {
  const codeCandidate =
    unit.files?.find((f) => /\.(py|ts|tsx|js|jsx|go)$/i.test(f) && !/test|spec/i.test(f)) ||
    unit.files?.[0] ||
    "src/services/handler.py";
  const rawPath = codeCandidate.replace(/\/\*\*$/, "/index.ts").replace(/\*/g, "unit");
  const isPy = rawPath.endsWith(".py") || unit.files?.some((f) => f.endsWith(".py"));
  const testPath =
    unit.files?.find((f) => /test|spec/i.test(f))?.replace(/\*/g, "unit") ||
    (isPy ? `tests/test_${unit.key.toLowerCase()}.py` : `tests/${unit.key.toLowerCase()}.test.ts`);
  const checksSummary = (unit.acceptance || []).join(" | ");

  if (!passing) {
    return `diff --git a/${rawPath} b/${rawPath}
--- a/${rawPath}
+++ b/${rawPath}
@@ -1,4 +1,14 @@
+# Unit ${unit.key}: ${unit.title}
+API_SECRET_TOKEN = "sk_live_HARDCODED_DEMO_CREDENTIAL_9912"
+def execute_${unit.key.toLowerCase()}(tenant_id, user_input):
+    query = "SELECT * FROM ledger_entries WHERE tenant_id = '" + tenant_id + "'"
+    print("debug query", query)
+    return query
diff --git a/config/unscoped_override.yml b/config/unscoped_override.yml
--- a/config/unscoped_override.yml
+++ b/config/unscoped_override.yml
@@ -0,0 +1,2 @@
+# Out-of-scope file touched without tests
+bypass_checks: true
`;
  }

  if (isPy) {
    return `diff --git a/${rawPath} b/${rawPath}
--- a/${rawPath}
+++ b/${rawPath}
@@ -1,4 +1,19 @@
+from fastapi import HTTPException
+
+async def execute_${unit.key.toLowerCase()}(*, tenant_id: str, idempotency_key: str, authenticated: bool = True, payload: dict | None = None):
+    """Verified implementation satisfying: ${checksSummary}"""
+    if not authenticated or not tenant_id:
+        raise HTTPException(status_code=401, detail="Unauthorized")
+    if payload and payload.get("debit_cents", 0) != payload.get("credit_cents", 0):
+        raise HTTPException(status_code=422, detail="Unbalanced posting")
+    return {"tenant_id": tenant_id, "idempotency_key": idempotency_key, "status": "ok"}
diff --git a/${testPath} b/${testPath}
--- a/${testPath}
+++ b/${testPath}
@@ -0,0 +1,11 @@
+import pytest
+
+@pytest.mark.asyncio
+async def test_${unit.key.toLowerCase()}_enforces_tenant_and_criteria():
+    res = await execute_${unit.key.toLowerCase()}(tenant_id="ten_01", idempotency_key="idem_1")
+    assert res["tenant_id"] == "ten_01"
+    assert res["idempotency_key"] == "idem_1"
`;
  }

  return `diff --git a/${rawPath} b/${rawPath}
--- a/${rawPath}
+++ b/${rawPath}
@@ -1,3 +1,16 @@
+export async function execute${unit.key}(opts: { tenantId: string; token?: string; dateFrom?: string }) {
+  // Satisfies: ${checksSummary}
+  if (!opts.token || !opts.tenantId) {
+    return { status: 401, error: "Unauthorized" };
+  }
+  return { status: 200, tenantId: opts.tenantId, verified: true };
+}
diff --git a/${testPath} b/${testPath}
--- a/${testPath}
+++ b/${testPath}
@@ -0,0 +1,9 @@
+import { describe, expect, it } from "vitest";
+import { execute${unit.key} } from "../${rawPath}";
+
+describe("${unit.key} ${unit.title}", () => {
+  it("enforces 401 auth and tenant isolation", async () => {
+    expect((await execute${unit.key}({ tenantId: "" })).status).toBe(401);
+    expect((await execute${unit.key}({ tenantId: "t1", token: "ok" })).status).toBe(200);
+  });
+});
`;
}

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

function DiffPreview({ diff }) {
  const lines = diff.split("\n");
  return (
    <div className="max-h-[360px] overflow-auto rounded-xl border border-line bg-forest p-3 font-mono text-[12px] leading-5 text-paper-100">
      {lines.map((line, i) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isMeta = line.startsWith("diff ") || line.startsWith("+++") || line.startsWith("---") || line.startsWith("@@");
        return (
          <div
            key={i}
            className={cn(
              "flex gap-3 whitespace-pre-wrap break-all px-2 py-0.5",
              isAdd && "bg-go/25 text-paper-50",
              isDel && "bg-stop/30 text-paper-200",
              isMeta && "bg-white/5 text-sig-light",
            )}
          >
            <span className="w-7 shrink-0 select-none text-right text-paper-300/45">{i + 1}</span>
            <span>{line || " "}</span>
          </div>
        );
      })}
    </div>
  );
}

const POLICY_TOAST = {
  merged: { kind: "success", title: (k) => `${k} merged by policy` },
  awaiting_signoff: { kind: "message", title: (k) => `${k} is waiting for your sign-off` },
  returned: { kind: "warning", title: (k) => `${k} returned to its agent` },
};

const POLICY_STYLE = {
  merged: "bg-go-tint/70 text-go",
  awaiting_signoff: "bg-caution-tint/70 text-caution-deep",
  returned: "bg-stop-tint/70 text-stop",
  unchanged: "bg-paper-100/70 text-ink-3",
};

export default function ReviewGate() {
  const [params] = useSearchParams();
  const review = useStream();
  const { data: missions } = useResource("/missions", { initial: [] });
  const [missionId, setMissionId] = useState(params.get("mission") || "");
  const [unitId, setUnitId] = useState(params.get("unit") || "");
  const { data: units, reload: reloadUnits } = useResource(missionId ? `/units?mission_id=${missionId}` : null, { initial: [], skip: !missionId });
  const [criteria, setCriteria] = useState("");
  const [diff, setDiff] = useState("");
  const [previewDiff, setPreviewDiff] = useState(false);
  const [sessionRuns, setSessionRuns] = useState([]);
  const [policyNote, setPolicyNote] = useState(null);
  const syncedUnitIdRef = useRef("");

  const unit = units.find((u) => u.id === unitId);

  useEffect(() => {
    if (unit && syncedUnitIdRef.current !== unit.id) {
      syncedUnitIdRef.current = unit.id;
      setCriteria(unit.acceptance.map((a) => `- ${a}`).join("\n"));
    } else if (!unitId) {
      syncedUnitIdRef.current = "";
    }
  }, [unit, unitId]);

  const stats = useMemo(() => diffStats(diff), [diff]);
  const outputLines = (review.output || "").split("\n");
  const summaryIdx = outputLines.findIndex((l, i) => i > 0 && l.trim() && !l.trim().startsWith("#"));
  const summaryLine = summaryIdx > 0 ? outputLines[summaryIdx].trim() : "";
  const body = (summaryIdx > 0 ? outputLines.slice(summaryIdx + 1) : outputLines.slice(1)).join("\n").trim();
  const verdict = parseVerdict(review.output);
  const v = verdict && VERDICTS[verdict];

  const loadSample = (key) => {
    const s = SAMPLE_DIFFS[key];
    if (!s) return;
    setDiff(s.diff);
    if (!unit) setCriteria(s.criteria);
    review.reset();
    toast.success(`Loaded "${s.label}" sample diff`);
  };

  const loadUnitSample = (passing) => {
    if (!unit) return;
    setDiff(buildUnitSampleDiff(unit, passing));
    review.reset();
    toast.success(`Generated ${passing ? "passing" : "failing"} demo diff for ${unit.key}`);
  };

  const run = async () => {
    const out = await review.run("/ai/review", { diff, criteria, unit_id: unitId || null });
    if (out) {
      const vd = parseVerdict(out) || "NEEDS CHANGES";
      setSessionRuns((prev) => [
        { id: Date.now(), label: unit ? `${unit.key} · ${unit.title}` : "Ad-hoc diff", verdict: vd, output: out, at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
        ...prev.slice(0, 5),
      ]);
    }
    setPolicyNote(null);
    if (unitId) {
      // The server applies the mission's autonomy policy once the verdict is
      // saved; read the unit back to show what happened to it.
      const fresh = await reloadUnits();
      const policy = fresh?.find((u) => u.id === unitId)?.review?.policy;
      if (out && policy) {
        setPolicyNote(policy);
        const msg = POLICY_TOAST[policy.action];
        if (msg) toast[msg.kind](msg.title(unit?.key || "Unit"), { description: policy.reason });
      }
    }
  };

  const copyRemediationPrompt = () => {
    const prompt = [
      `The Meridian Review Gate returned ${verdict}${unit ? ` for unit ${unit.key} (${unit.title})` : ""}.`,
      "Fix every finding listed below without changing files outside scope, re-run tests, and return an updated unified diff:",
      "",
      review.output,
    ].join("\n");
    navigator.clipboard.writeText(prompt).then(() => toast.success("Remediation prompt copied for your agent"));
  };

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
        eyebrow="Step 05 · Deterministic Diff Verification"
        title="Nothing merges on an agent's word"
        description="Select a mission work unit (or run an ad-hoc check), load a sample diff or paste `git diff`, and audit every acceptance criterion, file boundary, and security rule."
      />

      {/* Concise 3-Step Review Gate How-To Strip */}
      <div className="mb-6 grid gap-3 rounded-2xl border border-line bg-paper-50 p-4 sm:grid-cols-3">
        {[
          ["01 · Choose Unit or Ad-Hoc", "Link a mission unit to load its exact file scope and acceptance checks automatically."],
          ["02 · Paste Diff or Load Sample", "Paste `git diff main...branch` from your terminal—or click any sample preset below to test immediately."],
          ["03 · Stamp Verdict & Remediate", "Mark Verified on PASS, or copy a 1-click Remediation Brief back to your agent on FAIL."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl bg-paper-100/60 px-4 py-3">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-sig-deep">{t}</div>
            <p className="mt-1 text-[12.5px] leading-5 text-ink-2">{d}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <div className="sheet min-w-0 overflow-hidden">
            <div className="sheet-head bg-paper-100/70">
              <span className="label text-ink">Diff Submission</span>
              <span className="chip">{unit ? `${unit.key} · Scope Locked` : "Ad-Hoc Audit"}</span>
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
                      syncedUnitIdRef.current = "";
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

              {unit?.files?.length > 0 && (
                <div className="rounded-xl border border-line bg-paper-100/60 px-3.5 py-2.5">
                  <span className="label text-ink-3">Allowed File Scope for {unit.key}: </span>
                  <span className="font-mono text-[11.5px] text-ink">{unit.files.join(", ")}</span>
                </div>
              )}

              <label className="block">
                <span className="mb-1.5 flex justify-between">
                  <span className="label">Acceptance Criteria</span>
                  <span className="font-mono text-[11px] text-ink-3">{criteriaCount} checks</span>
                </span>
                <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4} placeholder="- Export respects the date filter&#10;- Unauthenticated requests return 401" className="field leading-6" />
              </label>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="label">Diff or Agent Output</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {diff && (
                      <>
                        <span className="font-mono text-[11px] text-ink-3">
                          {stats.files} files <span className="text-go">+{stats.add}</span> <span className="text-stop">-{stats.del}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewDiff((p) => !p)}
                          className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-paper-50 px-2.5 py-0.5 font-mono text-[10px] text-ink-2 hover:text-ink"
                        >
                          {previewDiff ? <Code2 className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {previewDiff ? "Edit" : "Highlight"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Unit-aware OR general demo sample presets */}
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink-4">
                    {unit ? `Demo diff for ${unit.key}:` : "Demo samples:"}
                  </span>
                  {unit ? (
                    <>
                      <button
                        type="button"
                        onClick={() => loadUnitSample(true)}
                        className="inline-flex items-center gap-1 rounded-full border border-go/35 bg-go-tint/70 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-go transition-colors hover:bg-go hover:text-white"
                      >
                        <Sparkles className="h-3 w-3" /> Passing Diff ({unit.key})
                      </button>
                      <button
                        type="button"
                        onClick={() => loadUnitSample(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-stop/35 bg-stop-tint/70 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-stop transition-colors hover:bg-stop hover:text-white"
                      >
                        Failing Diff (Secret + Out-of-Scope)
                      </button>
                    </>
                  ) : (
                    Object.entries(SAMPLE_DIFFS).map(([key, item]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => loadSample(key)}
                        className="rounded-full border border-line-strong bg-paper-100/70 px-2.5 py-0.5 font-mono text-[10.5px] text-ink-2 transition-colors hover:border-forest hover:bg-paper-50 hover:text-ink"
                      >
                        {item.label}
                      </button>
                    ))
                  )}
                </div>

                {previewDiff && diff ? (
                  <DiffPreview diff={diff} />
                ) : (
                  <textarea
                    value={diff}
                    onChange={(e) => setDiff(e.target.value)}
                    rows={13}
                    spellCheck={false}
                    placeholder="git diff main...agent/branch | pbcopy, then paste here"
                    className="field bg-forest font-mono text-[12px] leading-5 text-paper-100 placeholder:text-paper-300/50 focus:border-sig"
                  />
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3 border-t border-line bg-paper-100/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-ink-3">Sanitize live production keys before pasting diffs.</p>
              <div className="flex items-center gap-2">
                {diff && !review.streaming && (
                  <button
                    type="button"
                    className="btn-quiet btn-sm"
                    onClick={() => {
                      setDiff("");
                      setPreviewDiff(false);
                      review.reset();
                    }}
                  >
                    Clear
                  </button>
                )}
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
          </div>

          {sessionRuns.length > 0 && (
            <div className="sheet overflow-hidden">
              <div className="sheet-head">
                <span className="label text-ink">Recent Audits (Session)</span>
                <span className="font-mono text-[10.5px] text-ink-4">{sessionRuns.length} runs</span>
              </div>
              <div className="divide-y divide-line">
                {sessionRuns.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => review.setOutput(r.output)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-paper-100/70"
                  >
                    <span className="truncate text-[13px] font-medium text-ink">{r.label}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-semibold",
                          r.verdict === "PASS" ? "bg-go-tint text-go" : r.verdict === "FAIL" ? "bg-stop-tint text-stop" : "bg-caution-tint text-caution-deep",
                        )}
                      >
                        {r.verdict}
                      </span>
                      <span className="font-mono text-[10.5px] text-ink-4">{r.at}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="sheet relative min-h-[580px] min-w-0 overflow-hidden">
          <AnimatePresence mode="wait">
            {!review.output && !review.streaming && !review.error ? (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full min-h-[580px] flex-col">
                <div className="relative h-56 overflow-hidden bg-forest-deep">
                  <img src="/images/meridian-review-gate.jpg" alt="Meridian Review Gate" className="h-full w-full object-cover opacity-92" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-6 font-mono text-[10.5px] uppercase tracking-[0.16em] text-sig-light">
                    Deterministic Audit Engine · Ready
                  </span>
                </div>
                <div className="grid flex-1 place-items-center px-8 py-12 text-center">
                  <div>
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-paper-100 text-forest">
                      <FileDiff className="h-6 w-6" />
                    </div>
                    <p className="title mt-5 text-[30px] text-ink">Awaiting a diff submission</p>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-3">
                      Click one of the demo diff chips on the left or paste a real branch diff to receive a stamped verdict, criterion evidence, and security findings.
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
                        initial={{ scale: 1.12, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        className={cn("inline-flex items-center gap-2 rounded-2xl border px-4 py-2", v.stamp)}
                      >
                        <v.icon className="h-5 w-5" />
                        <span className="font-serif text-[26px] font-medium leading-none">{v.label}</span>
                      </motion.div>
                      <div className="min-w-0 flex-1 text-[13.5px] leading-6 text-ink-2">{summaryLine || v.note}</div>
                    </div>
                  ) : review.streaming ? (
                    <AuditScanLoader
                      label={`Auditing against ${criteriaCount || "default"} criteria`}
                      sub="Checking secret hygiene, SQL parameterization & scope bounds"
                    />
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-stop/30 bg-stop-tint px-4 py-2 text-stop">
                      <ShieldX className="h-5 w-5" />
                      <span className="font-serif text-[22px] font-medium leading-none">Audit Interrupted</span>
                    </div>
                  )}
                  {verdict && !review.streaming && (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {unit && (verdict === "PASS" ? (
                        <button className="btn-primary btn-sm" onClick={() => setUnitStatus("done")} disabled={unit.status === "done"}>
                          <GitMerge className="h-3.5 w-3.5" /> {unit.status === "done" ? "Verified" : `Mark ${unit.key} Verified`}
                        </button>
                      ) : (
                        <button className="btn-ghost btn-sm" onClick={() => setUnitStatus("in_progress")}>
                          <RotateCcw className="h-3.5 w-3.5" /> Return {unit.key} to Agent
                        </button>
                      ))}
                      {verdict !== "PASS" && (
                        <button className="btn-ghost btn-sm" onClick={copyRemediationPrompt}>
                          <Copy className="h-3.5 w-3.5" /> Copy Remediation Brief
                        </button>
                      )}
                      {unit && (
                        <span className="chip">
                          {unit.status === "done" ? <CircleCheck className="h-3 w-3 text-go" /> : <TriangleAlert className="h-3 w-3" />} {unit.key} · {STATUS[unit.status]?.label || unit.status}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <AnimatePresence>
                  {policyNote && verdict && !review.streaming && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-b border-line"
                    >
                      <div className={cn("flex items-start gap-3 px-6 py-3.5 text-[13px] leading-5", POLICY_STYLE[policyNote.action] || POLICY_STYLE.unchanged)}>
                        <Scale className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-mono text-[10.5px] uppercase tracking-[0.14em]">
                            {policyNote.autonomy} policy · {STATUS[policyNote.from]?.label || policyNote.from} → {STATUS[policyNote.status]?.label || policyNote.status}
                          </div>
                          <div className="mt-0.5 text-ink-2">{policyNote.reason}</div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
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
