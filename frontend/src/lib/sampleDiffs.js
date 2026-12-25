/** Diffs for trying a review without a repository. */
export const SAMPLE_DIFFS = {
  pass: {
    label: "Good",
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
    label: "Unfinished",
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
    label: "Unsafe",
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

/** A made-up diff that fits a unit's own files, so a sample mission can be tried end to end. */
export function buildUnitSampleDiff(unit, passing = true) {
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
