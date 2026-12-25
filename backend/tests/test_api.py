from backend.retrieval import rank
from backend.tests.conftest import USER_A, USER_B, sse_text


def make_mission(client, headers=USER_A, **extra):
    body = {"intent": "Incident timeline tool that merges PagerDuty alerts and Slack threads", "stack": ["FastAPI", "React"], **extra}
    resp = client.post("/api/missions", json=body, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_health(client):
    assert client.get("/api/health").json()["status"] == "OK"


def test_auth_is_required(client):
    assert client.get("/api/missions").status_code == 401
    assert client.get("/api/missions", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_legacy_password_endpoints_stay_disabled(client):
    assert client.post("/api/auth/login", json={"email": "a@b.c", "password": "x"}).status_code == 400


def test_mission_lifecycle(client):
    m = make_mission(client)
    assert m["phase"] == "draft"

    spec = sse_text(client.post("/api/ai/spec", json={"mission_id": m["id"]}, headers=USER_A).text)
    assert "## Acceptance criteria" in spec
    detail = client.get(f"/api/missions/{m['id']}", headers=USER_A).json()
    assert detail["mission"]["phase"] == "specced"
    assert detail["mission"]["spec"].startswith("# ")
    assert detail["mission"]["title"] != "Untitled mission"

    plan = client.post("/api/ai/decompose", json={"mission_id": m["id"]}, headers=USER_A).json()
    units = plan["units"]
    assert len(units) >= 6
    keys = {u["key"] for u in units}
    for u in units:
        assert set(u["depends_on"]) <= keys
        assert u["verify"], "every unit needs a verify command"
    assert plan["critical_path"]

    # Waves respect dependencies.
    wave = {u["key"]: u["wave"] for u in units}
    for u in units:
        for d in u["depends_on"]:
            assert wave[d] < u["wave"]

    # Completing dependencies unblocks dependents.
    blocked = next(u for u in units if u["depends_on"])
    assert not blocked["ready"]
    by_key = {u["key"]: u for u in units}
    for d in blocked["depends_on"]:
        r = client.patch(f"/api/units/{by_key[d]['id']}", json={"status": "done"}, headers=USER_A)
        assert r.status_code == 200
    refreshed = client.get(f"/api/units?mission_id={m['id']}", headers=USER_A).json()
    assert next(u for u in refreshed if u["id"] == blocked["id"])["ready"]
    assert client.get(f"/api/missions/{m['id']}", headers=USER_A).json()["mission"]["phase"] == "executing"

    handoff = client.get(f"/api/missions/{m['id']}/handoff", headers=USER_A)
    assert handoff.status_code == 200 and "# Work units" in handoff.text


def test_decompose_requires_spec(client):
    m = make_mission(client)
    assert client.post("/api/ai/decompose", json={"mission_id": m["id"]}, headers=USER_A).status_code == 409


def test_dependency_edits_recompute_waves_and_reject_cycles(client):
    m = make_mission(client)
    a = client.post("/api/units", json={"mission_id": m["id"], "title": "Schema"}, headers=USER_A).json()
    b = client.post("/api/units", json={"mission_id": m["id"], "title": "API", "depends_on": [a["key"]]}, headers=USER_A).json()
    assert (a["wave"], b["wave"]) == (1, 2)
    # Try to create a cycle: a depends on b.
    cyc = client.patch(f"/api/units/{a['id']}", json={"depends_on": [b["key"]]}, headers=USER_A)
    assert cyc.status_code == 422
    units = {u["key"]: u for u in client.get(f"/api/units?mission_id={m['id']}", headers=USER_A).json()}
    assert not (b["key"] in units[a["key"]]["depends_on"] and a["key"] in units[b["key"]]["depends_on"])
    # Deleting a unit detaches it from dependents.
    client.delete(f"/api/units/{a['id']}", headers=USER_A)
    remaining = client.get(f"/api/units?mission_id={m['id']}", headers=USER_A).json()
    assert all(a["key"] not in u["depends_on"] for u in remaining)


def test_unit_validation(client):
    m = make_mission(client)
    bad = client.post("/api/units", json={"mission_id": m["id"], "title": "X1", "risk": "extreme"}, headers=USER_A)
    assert bad.status_code == 422


def test_tenant_isolation(client):
    m = make_mission(client)
    assert client.get(f"/api/missions/{m['id']}", headers=USER_B).status_code == 404
    assert client.put(f"/api/missions/{m['id']}", json={"title": "pwned"}, headers=USER_B).status_code == 404
    assert client.delete(f"/api/missions/{m['id']}", headers=USER_B).status_code == 404
    u = client.post("/api/units", json={"mission_id": m["id"], "title": "Mine"}, headers=USER_A).json()
    assert client.patch(f"/api/units/{u['id']}", json={"status": "done"}, headers=USER_B).status_code == 404
    assert all(x["id"] != m["id"] for x in client.get("/api/missions", headers=USER_B).json())


def test_review_gate_flags_secrets_and_records_verdict(client):
    m = make_mission(client)
    u = client.post("/api/units", json={"mission_id": m["id"], "title": "Add client", "acceptance": ["client retries requests"]}, headers=USER_A).json()
    diff = "+++ b/src/client.py\n+API_KEY = 'sk-live-1234567890abcdef'\n+def call():\n+    return retry(requests.get(URL))\n"
    text = sse_text(client.post("/api/ai/review", json={"diff": diff, "unit_id": u["id"]}, headers=USER_A).text)
    assert text.startswith("VERDICT: FAIL")
    unit = next(x for x in client.get(f"/api/units?mission_id={m['id']}", headers=USER_A).json() if x["id"] == u["id"])
    assert unit["review"]["verdict"] == "FAIL"


def test_vault_search_ask_and_context(client):
    client.post("/api/vault", json={"title": "Deploy runbook", "content": "Deploys run through GitHub Actions. Rollback with `make rollback`.", "kind": "runbook"}, headers=USER_A)
    client.post("/api/vault", json={"title": "Style guide", "content": "Use ruff and black. Functions are snake_case.", "kind": "convention"}, headers=USER_A)
    found = client.post("/api/vault/search", json={"query": "how do we rollback a deploy"}, headers=USER_A).json()
    assert found["results"][0]["title"] == "Deploy runbook"
    ask = client.post("/api/ai/ask", json={"question": "How do I rollback?"}, headers=USER_A).text
    assert '"sources"' in ask.splitlines()[0]
    agents_md = sse_text(client.post("/api/ai/context-file", json={}, headers=USER_A).text)
    assert agents_md.startswith("# AGENTS.md")
    assert client.post("/api/vault", json={"title": "x", "content": "y", "kind": "nope"}, headers=USER_A).status_code == 422


def test_stats(client):
    stats = client.get("/api/stats", headers=USER_A).json()
    assert stats["missions"] >= 1
    assert set(stats["units"]) == {"todo", "in_progress", "review", "done"}


def test_rank_prefers_title_and_ignores_stopwords():
    docs = [{"title": "Auth design", "content": "tokens are verified"}, {"title": "Misc", "content": "the and of auth"}]
    assert rank("the auth", docs)[0][1]["title"] == "Auth design"
    assert rank("the and of", docs) == []


def test_wave_dispatch_collisions_and_seed_demo(client):
    seeded = client.post("/api/stats/seed-demo", headers=USER_A)
    assert seeded.status_code == 201
    mid = seeded.json()["mission_id"]
    detail = client.get(f"/api/missions/{mid}", headers=USER_A).json()
    assert len(detail["units"]) >= 6
    assert "collisions" in detail

    # Create two parallel units in wave 1 sharing a file path and verify collision detection
    m2 = make_mission(client)
    a = client.post("/api/units", json={"mission_id": m2["id"], "title": "Auth A", "files": ["src/auth/**"]}, headers=USER_A).json()
    b = client.post("/api/units", json={"mission_id": m2["id"], "title": "Auth B", "files": ["src/auth/jwt.py"]}, headers=USER_A).json()
    d2 = client.get(f"/api/missions/{m2['id']}", headers=USER_A).json()
    assert len(d2["collisions"]) == 1
    assert set(d2["collisions"][0]["units"]) == {a["key"], b["key"]}

    # Dispatch wave moves ready wave 1 units to in_progress
    dispatched = client.post(f"/api/missions/{m2['id']}/dispatch-wave", headers=USER_A)
    assert dispatched.status_code == 200
    assert dispatched.json()["wave"] == 1
    assert set(dispatched.json()["dispatched"]) == {a["key"], b["key"]}

    # Actual tokens update persists
    patched = client.patch(f"/api/units/{a['id']}", json={"actual_tokens": 42000}, headers=USER_A)
    assert patched.status_code == 200
    assert patched.json()["actual_tokens"] == 42000


def test_duplicate_mission_vault_export_and_stats_attention(client):
    m = make_mission(client, title="Billing Sync")
    u1 = client.post("/api/units", json={"mission_id": m["id"], "title": "Schema"}, headers=USER_A).json()
    client.post("/api/units", json={"mission_id": m["id"], "title": "Webhook", "depends_on": [u1["key"]]}, headers=USER_A).json()

    # Duplicate mission clones units and resets status/review
    dup = client.post(f"/api/missions/{m['id']}/duplicate", headers=USER_A)
    assert dup.status_code == 201, dup.text
    dup_id = dup.json()["id"]
    assert dup.json()["title"].endswith("(Copy)")
    dup_detail = client.get(f"/api/missions/{dup_id}", headers=USER_A).json()
    assert len(dup_detail["units"]) == 2
    assert {u["title"] for u in dup_detail["units"]} == {"Schema", "Webhook"}
    assert all(u["status"] == "todo" for u in dup_detail["units"])

    # Stats returns live runtime info and attention queues
    client.patch(f"/api/units/{u1['id']}", json={"status": "review"}, headers=USER_A)
    stats = client.get("/api/stats", headers=USER_A).json()
    assert "runtime" in stats and stats["runtime"]["data"] in {"memory", "sqlite", "supabase"}
    assert "attention" in stats
    assert any(item["id"] == u1["id"] for item in stats["attention"]["in_review"])
    assert any(item["mission_id"] == dup_id for item in stats["attention"]["ready"])

    # Vault export returns combined markdown
    client.post("/api/vault", json={"title": "API Error Format", "content": "Always return `{ error, code }` JSON payloads.", "kind": "convention"}, headers=USER_A)
    exported = client.get("/api/vault/export", headers=USER_A)
    assert exported.status_code == 200
    assert "API Error Format" in exported.text
    assert "{ error, code }" in exported.text

    # Context file extracts actual conventions rather than placeholder TODOs
    agents_md = sse_text(client.post("/api/ai/context-file", json={}, headers=USER_A).text)
    assert "API Error Format" in agents_md
    assert "# TODO" not in agents_md


def test_review_gate_accepts_plain_code_snippet(client):
    code = (
        "def charge_invoice(tenant_id: str, amount_cents: int):\n"
        "    assert amount_cents > 0\n"
        "    return {'tenant_id': tenant_id, 'amount_cents': amount_cents}\n"
        "def test_charge_invoice():\n"
        "    assert charge_invoice('t1', 500)['amount_cents'] == 500\n"
    )
    text = sse_text(client.post("/api/ai/review", json={"diff": code}, headers=USER_A).text)
    assert text.startswith("VERDICT: PASS")
    assert "code snippet" in text


def test_domain_accurate_ai_and_multi_sample_seed(client):
    # Refine on billing must not say billing is out of scope
    refined = sse_text(
        client.post(
            "/api/ai/refine",
            json={"intent": "Build CSV and PDF billing invoice exports with tenant RLS"},
            headers=USER_A,
        ).text
    )
    assert "Out of scope: billing" not in refined

    # Spec & decompose adapt to SAML/SSO domain
    sso_m = client.post(
        "/api/missions",
        json={"intent": "Add enterprise SAML 2.0 SSO and SCIM user provisioning", "stack": ["TypeScript", "Next.js"]},
        headers=USER_A,
    ).json()
    sso_spec = sse_text(client.post("/api/ai/spec", json={"mission_id": sso_m["id"]}, headers=USER_A).text)
    assert "SAML" in sso_spec
    sso_plan = client.post("/api/ai/decompose", json={"mission_id": sso_m["id"]}, headers=USER_A).json()
    assert any("sso" in " ".join(u["files"]).lower() or "saml" in u["title"].lower() for u in sso_plan["units"])
    assert "collisions" in sso_plan

    # Review gate recognizes short 3-char tokens like 401 and SQL safety criteria
    passing_diff = (
        "+++ b/src/routes/exports.py\n"
        "+def export_csv(user):\n"
        "+    if not user: raise HTTPException(status_code=401)\n"
        "+    return db.fetch('SELECT id FROM invoices WHERE tenant_id = $1', [user.tenant_id])\n"
        "+++ b/tests/test_exports.py\n"
        "+def test_401(): assert True\n"
    )
    rev = sse_text(
        client.post(
            "/api/ai/review",
            json={"diff": passing_diff, "criteria": "- Returns 401 when unauthenticated\n- No raw SQL concatenation"},
            headers=USER_A,
        ).text
    )
    assert rev.startswith("VERDICT: PASS")
    assert "⚠️" not in rev

    # Calling seed-demo again is idempotent (does not duplicate already-seeded sample missions)
    again = client.post("/api/stats/seed-demo?preset=all", headers=USER_A).json()
    assert again["missions_created"] == 0


def test_security_headers_and_service_identity(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["service"] == "meridian"
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "DENY"


def test_duplicate_mission_resets_unit_timestamps(client):
    m = make_mission(client, title="Timestamp Reset Check")
    u = client.post("/api/units", json={"mission_id": m["id"], "title": "Build API"}, headers=USER_A).json()
    client.patch(f"/api/units/{u['id']}", json={"status": "done"}, headers=USER_A)
    dup = client.post(f"/api/missions/{m['id']}/duplicate", headers=USER_A).json()
    dup_units = client.get(f"/api/units?mission_id={dup['id']}", headers=USER_A).json()
    assert dup_units[0]["status"] == "todo"
    assert dup_units[0]["started_at"] is None
    assert dup_units[0]["completed_at"] is None


def test_sqlite_table_persists_across_reopen(tmp_path):
    import asyncio
    import threading
    from backend.database import SQLiteTable

    db_file = tmp_path / "meridian_test.db"
    lock = threading.Lock()
    t1 = SQLiteTable(db_file, "missions", lock)

    async def scenario():
        await t1.insert({"id": "m1", "user_id": "u1", "title": "Persist Me", "created_at": "2026-12-20T00:00:00Z"})
        await t1.update({"id": "m1", "user_id": "u1"}, {"title": "Persisted Updated"})
        # Open a brand-new table handle against the same SQLite file
        t2 = SQLiteTable(db_file, "missions", threading.Lock())
        row = await t2.find_one({"id": "m1", "user_id": "u1"})
        assert row is not None and row["title"] == "Persisted Updated"
        assert await t2.count({"user_id": "u1"}) == 1
        assert await t2.delete({"id": "m1", "user_id": "u1"}) == 1
        assert await t2.count({"user_id": "u1"}) == 0

    asyncio.run(scenario())





def test_deleting_a_mission_keeps_its_vault_records(client):
    """The dialog promises this. Postgres cascades the foreign key, so the
    records have to be detached before the mission row goes."""
    m = make_mission(client)
    doc = client.post("/api/vault", headers=USER_A,
                      json={"title": "Scoped ADR", "content": "Keep me", "mission_id": m["id"]}).json()
    assert client.delete(f"/api/missions/{m['id']}", headers=USER_A).status_code == 200
    kept = {d["id"]: d for d in client.get("/api/vault", headers=USER_A).json()}
    assert doc["id"] in kept
    assert kept[doc["id"]]["mission_id"] is None
