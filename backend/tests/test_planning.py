"""Planning a mission: streamed progress, safe replacement, tidy lists."""
import asyncio
import json

import pytest

from backend import ai_engine, graph
from backend.database import MemoryTable, SQLiteTable, SupabaseTable, db
from backend.tests.conftest import USER_A


def specced_mission(client):
    m = client.post("/api/missions", json={"intent": "Export invoices as CSV files"}, headers=USER_A).json()
    client.put(f"/api/missions/{m['id']}", json={"spec": "# Export\nInvoices as CSV."}, headers=USER_A)
    return m["id"]


def plan_events(client, mission_id):
    body = client.post("/api/ai/decompose", json={"mission_id": mission_id, "stream": True}, headers=USER_A).text
    return [json.loads(line[6:]) for line in body.splitlines() if line.startswith("data: {")]


def unit(key, files=(), deps=()):
    return {"title": key, "status": "todo", "meta": {"key": key, "files": list(files), "depends_on": list(deps)}}


def test_streamed_plan_names_each_unit_then_returns_the_saved_graph(client):
    mission_id = specced_mission(client)
    events = plan_events(client, mission_id)
    planned = [e["planned"] for e in events if "planned" in e]
    plan = events[-1]["plan"]
    assert sorted(planned) == sorted(u["title"] for u in plan["units"])
    saved = client.get(f"/api/missions/{mission_id}", headers=USER_A).json()
    assert saved["units"] == plan["units"]
    assert saved["critical_path"] == plan["critical_path"]


def test_plan_cut_off_part_way_is_asked_for_again(client, monkeypatch):
    async def cut_off(kind, messages, inputs):
        yield ai_engine._sse('{"units": [{"title": "Half a pl')
        yield ai_engine.sse_error(ai_engine.INTERRUPTED)

    monkeypatch.setattr(ai_engine, "stream", cut_off)
    events = plan_events(client, specced_mission(client))
    assert {"restarted": True} in events
    assert len(events[-1]["plan"]["units"]) >= 6


def test_provider_failure_reaches_the_client(client, monkeypatch):
    async def down(kind, messages, inputs):
        yield ai_engine.sse_error(ai_engine.RATE_LIMITED)

    monkeypatch.setattr(ai_engine, "stream", down)
    assert plan_events(client, specced_mission(client)) == [{"error": {"message": ai_engine.RATE_LIMITED}}]


def test_failed_save_keeps_the_previous_plan(client, monkeypatch):
    mission_id = specced_mission(client)
    client.post("/api/ai/decompose", json={"mission_id": mission_id}, headers=USER_A)
    before = client.get(f"/api/missions/{mission_id}", headers=USER_A).json()["units"]

    async def refuse(rows):
        raise RuntimeError("database said no")

    monkeypatch.setattr(db.units, "insert_many", refuse)
    events = plan_events(client, mission_id)
    monkeypatch.undo()
    assert "previous plan" in events[-1]["error"]["message"]
    assert client.get(f"/api/missions/{mission_id}", headers=USER_A).json()["units"] == before


def test_adding_to_a_plan_keeps_keys_unique(client):
    mission_id = specced_mission(client)
    first = client.post("/api/ai/decompose", json={"mission_id": mission_id}, headers=USER_A).json()["units"]
    both = client.post("/api/ai/decompose", json={"mission_id": mission_id, "replace": False}, headers=USER_A).json()["units"]
    keys = [u["key"] for u in both]
    assert len(both) == 2 * len(first) and len(set(keys)) == len(keys)


def test_units_sharing_a_file_are_put_in_different_waves():
    units = graph.sanitize([
        unit("U1", ["src/api/users.py"]),
        unit("U2", ["src/api/*"]),
        unit("U3", ["web/app.tsx"]),
        unit("U4", ["src/api/users.py"]),
    ])
    graph.separate_collisions(units)
    assert {u["meta"]["key"]: u["sprint"] for u in units} == {"U1": 1, "U2": 2, "U3": 1, "U4": 3}
    assert graph.file_collisions(units) == []


def test_a_whole_top_level_folder_does_not_serialise_the_plan():
    units = graph.sanitize([unit("U1", ["src/**"]), unit("U2", ["src/a.py"]), unit("U3", ["src/b.py"])])
    graph.separate_collisions(units)
    assert {u["sprint"] for u in units} == {1}
    assert len(graph.file_collisions(units)) == 2


def test_mission_list_leaves_out_the_spec_text(client):
    mission_id = specced_mission(client)
    listed = next(m for m in client.get("/api/missions", headers=USER_A).json() if m["id"] == mission_id)
    assert "spec" not in listed and listed["has_spec"] is True and listed["phase"] == "specced"


def test_deleting_a_middle_unit_closes_the_gap_in_waves(client):
    m = client.post("/api/missions", json={"intent": "Three steps in a row"}, headers=USER_A).json()
    units, deps = [], []
    for title in ("One", "Two", "Three"):
        made = client.post("/api/units", json={"mission_id": m["id"], "title": title, "depends_on": deps}, headers=USER_A).json()
        units.append(made)
        deps = [made["key"]]
    assert [u["wave"] for u in units] == [1, 2, 3]
    client.delete(f"/api/units/{units[1]['id']}", headers=USER_A)
    left = client.get(f"/api/units?mission_id={m['id']}", headers=USER_A).json()
    assert [(u["title"], u["wave"], u["depends_on"]) for u in left] == [("One", 1, []), ("Three", 1, [])]


def test_command_center_reads_its_tables_together(client, monkeypatch):
    running = peak = 0

    def slow(real):
        async def call(*args, **kwargs):
            nonlocal running, peak
            running += 1
            peak = max(peak, running)
            await asyncio.sleep(0.02)
            running -= 1
            return await real(*args, **kwargs)
        return call

    for table, method in ((db.missions, "find"), (db.units, "find"), (db.events, "find"), (db.vault, "count")):
        monkeypatch.setattr(table, method, slow(getattr(table, method)))
    assert client.get("/api/stats", headers=USER_A).status_code == 200
    assert peak == 4


@pytest.mark.parametrize("make", [
    lambda tmp: MemoryTable("t"),
    lambda tmp: SQLiteTable(tmp / "t.db", "t", __import__("threading").Lock()),
])
def test_list_filters_and_column_selection(make, tmp_path):
    async def run():
        table = make(tmp_path)
        await table.insert_many([{"id": i, "user_id": "u", "body": i * 9} for i in "abc"])
        found = await table.find({"id": ["a", "c"], "user_id": "u"}, order=("id", False), columns=("id",))
        removed = await table.delete({"id": ["a", "c"], "user_id": "u"})
        return found, removed, await table.count({})

    assert asyncio.run(run()) == ([{"id": "a"}, {"id": "c"}], 2, 1)


def test_supabase_uses_the_same_filters_and_columns():
    seen = []

    class Builder:
        def __getattr__(self, name):
            def call(*args, **_kwargs):
                seen.append((name, *args))
                return self
            return call

        data = []

    asyncio.run(SupabaseTable(Builder(), "t").find({"id": ["a", "b"], "user_id": "u"}, columns=("id", "meta")))
    assert ("select", "id,meta") in seen
    assert ("in_", "id", ["a", "b"]) in seen and ("eq", "user_id", "u") in seen


def test_published_blueprints_are_not_marked_verified(client):
    made = client.post("/api/community/blueprints", headers=USER_A, json={
        "title": "My own playbook", "category": "Platform", "summary": "What we do for releases.",
        "intent": "Release a service with a canary and an automatic rollback.", "stack": ["Go"],
    })
    assert made.status_code == 201 and made.json()["verified"] is False
