from backend import policy
from backend.tests.conftest import USER_A, sse_text

CLEAN_DIFF = (
    "+++ b/src/export.py\n"
    "+def export_rows(tenant_id: str, rows):\n"
    "+    return [r for r in rows if r['tenant_id'] == tenant_id]\n"
    "+++ b/tests/test_export.py\n"
    "+def test_export_rows():\n"
    "+    assert export_rows('t1', [{'tenant_id': 't1'}]) == [{'tenant_id': 't1'}]\n"
)
LEAKY_DIFF = "+++ b/src/client.py\n+API_KEY = 'sk-live-1234567890abcdef'\n"


def test_failing_verdict_returns_unit_to_agent():
    out = policy.decide("autonomous", "FAIL", "low", "review")
    assert out == {"action": "returned", "status": "in_progress", "reason": out["reason"]}
    assert policy.decide("supervised", "NEEDS CHANGES", "low", "done")["status"] == "in_progress"
    assert policy.decide("assisted", "FAIL", "low", "in_progress")["action"] == "unchanged"


def test_pass_follows_autonomy_level():
    assert policy.decide("supervised", "PASS", "low", "in_progress")["status"] == "review"
    assert policy.decide("assisted", "PASS", "medium", "in_progress")["status"] == "done"
    assert policy.decide("assisted", "PASS", "high", "in_progress")["status"] == "review"
    assert policy.decide("autonomous", "PASS", "high", "in_progress")["status"] == "done"
    assert policy.decide("autonomous", "PASS", "critical", "in_progress")["status"] == "review"
    assert policy.decide("autonomous", "PASS", "low", "in_progress", on_critical_path=True)["status"] == "review"


def test_pass_never_reopens_a_verified_unit():
    out = policy.decide("supervised", "PASS", "low", "done")
    assert out["action"] == "unchanged" and out["status"] == "done"


def test_verdict_parsing():
    assert policy.verdict_from_text("VERDICT: PASS\nok") == "PASS"
    assert policy.verdict_from_text("VERDICT: NEEDS CHANGES\n") == "NEEDS CHANGES"
    assert policy.verdict_from_text("VERDICT: FAIL") == "FAIL"
    assert policy.verdict_from_text("hello") is None


def _unit(client, autonomy, risk="low"):
    m = client.post("/api/missions", json={"intent": "Tenant scoped CSV export", "autonomy": autonomy}, headers=USER_A).json()
    u = client.post("/api/units", json={"mission_id": m["id"], "title": "Export rows", "risk": risk,
                                        "acceptance": ["export rows filtered by tenant"]}, headers=USER_A).json()
    return m, u


def _get(client, unit_id):
    return next(u for u in client.get("/api/units", headers=USER_A).json() if u["id"] == unit_id)


def test_review_gate_applies_policy_and_stamps_lifecycle(client):
    # A lone unit is its own critical path, so autonomous mode parks it for a human.
    _, u = _unit(client, "autonomous")
    client.patch(f"/api/units/{u['id']}", json={"status": "in_progress"}, headers=USER_A)
    started = _get(client, u["id"])["started_at"]
    assert started

    sse_text(client.post("/api/ai/review", json={"diff": CLEAN_DIFF, "unit_id": u["id"]}, headers=USER_A).text)
    after = _get(client, u["id"])
    assert after["review"]["verdict"] == "PASS"
    assert after["review"]["policy"]["action"] == "awaiting_signoff"
    assert after["status"] == "review"

    # Assisted + low risk merges straight away and records completion.
    _, u2 = _unit(client, "assisted")
    sse_text(client.post("/api/ai/review", json={"diff": CLEAN_DIFF, "unit_id": u2["id"]}, headers=USER_A).text)
    merged = _get(client, u2["id"])
    assert merged["status"] == "done" and merged["completed_at"] and merged["started_at"]

    # A failing review reopens it and clears completion.
    sse_text(client.post("/api/ai/review", json={"diff": LEAKY_DIFF, "unit_id": u2["id"]}, headers=USER_A).text)
    reopened = _get(client, u2["id"])
    assert reopened["status"] == "in_progress"
    assert reopened["completed_at"] is None
    assert reopened["review"]["policy"]["action"] == "returned"


def test_health_reports_storage(client):
    body = client.get("/api/health").json()
    assert body["db"] == "ok" and body["status"] == "OK"
