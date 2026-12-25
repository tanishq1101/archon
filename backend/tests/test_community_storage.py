"""The Supabase document tables behind the community pages."""
import asyncio
import threading
import time

from backend.database import SupabaseDocTable
from backend.routers import community


class FakeResult:
    def __init__(self, data):
        self.data = data


class FakeQuery:
    def __init__(self, store, name):
        self.store, self.name, self.op, self.filters, self.arg, self.kwargs = store, name, "select", {}, None, {}

    def select(self, *_a, **_k):
        return self

    def upsert(self, rows, **kwargs):
        self.op, self.arg, self.kwargs = "upsert", rows, kwargs
        return self

    def update(self, patch):
        self.op, self.arg = "update", patch
        return self

    def delete(self):
        self.op = "delete"
        return self

    def eq(self, key, value):
        self.filters[key] = value
        return self

    def order(self, *_a, **_k):
        return self

    def limit(self, _n):
        return self

    def execute(self):
        if self.name in self.store.missing:
            raise RuntimeError("{'code': 'PGRST205', 'message': \"Could not find the table in the schema cache\"}")
        rows = self.store.rows.setdefault(self.name, {})
        hit = [r for r in rows.values() if all(r.get(k) == v for k, v in self.filters.items())]
        if self.op == "upsert":
            for row in self.arg:
                if not (self.kwargs.get("ignore_duplicates") and row["id"] in rows):
                    rows[row["id"]] = dict(row)
        elif self.op == "update":
            for row in hit:
                row.update(self.arg)
        elif self.op == "delete":
            for row in hit:
                rows.pop(row["id"])
        return FakeResult([dict(r) for r in hit])


class FakeClient:
    def __init__(self, missing=()):
        self.rows, self.missing = {}, set(missing)

    def table(self, name):
        return FakeQuery(self, name)


def run(coro):
    return asyncio.run(coro)


def test_documents_survive_a_new_server_instance():
    client = FakeClient()
    first = SupabaseDocTable(client, "posts")
    run(first.insert({"id": "p1", "title": "A", "likes": 0, "created_at": "2026-01-02T00:00:00Z"}))
    run(first.update({"id": "p1"}, {"likes": 3}))
    second = SupabaseDocTable(client, "posts")
    assert run(second.find_one({"id": "p1"}))["likes"] == 3
    assert run(second.count({})) == 1
    assert run(second.delete({"id": "p1"})) == 1
    assert run(second.find({})) == []


def test_seeding_twice_does_not_overwrite_what_people_changed():
    table = SupabaseDocTable(FakeClient(), "posts")
    seed = [{"id": "p1", "likes": 0, "created_at": "2026-01-01T00:00:00Z"}]
    run(table.insert_many(seed))
    run(table.update({"id": "p1"}, {"likes": 5}))
    run(table.insert_many(seed))
    assert run(table.find_one({"id": "p1"}))["likes"] == 5


def test_missing_table_falls_back_to_memory():
    table = SupabaseDocTable(FakeClient(missing={"posts"}), "posts")
    run(table.insert({"id": "p1", "created_at": "2026-01-01T00:00:00Z"}))
    assert run(table.count({})) == 1


class SlowCountingClient(FakeClient):
    """Records how many reads the server makes and how many overlap."""

    def __init__(self):
        super().__init__()
        self.reads, self.in_flight, self.peak = 0, 0, 0
        self.guard = threading.Lock()

    def table(self, name):
        client, query = self, super().table(name)
        execute = query.execute

        def slow_execute():
            with client.guard:
                client.reads += query.op == "select"
                client.in_flight += 1
                client.peak = max(client.peak, client.in_flight)
            time.sleep(0.05)
            try:
                return execute()
            finally:
                with client.guard:
                    client.in_flight -= 1

        query.execute = slow_execute
        return query


def test_overview_reads_each_table_once_and_together(monkeypatch):
    """Production took 4.5 to 9 seconds: seven database round trips in a row."""
    client = SlowCountingClient()
    for attr in ("community_posts", "community_blueprints", "community_guilds"):
        monkeypatch.setattr(community.db, attr, SupabaseDocTable(client, attr))
    monkeypatch.setattr(community, "_seeded", False, raising=False)

    run(community.community_overview())
    client.reads, client.peak = 0, 0
    result = run(community.community_overview())

    assert result["metrics"]["posts"] > 0
    assert client.reads == 3
    assert client.peak == 3
