"""Storage layer.

Three interchangeable backends expose the same small async API:

    await table.find(query, order=("created_at", True), limit=100, offset=0)
    await table.find_one(query)
    await table.insert(doc) / insert_many(docs)
    await table.update(query, patch)  -> updated row or None
    await table.delete(query)         -> number of rows removed
    await table.count(query)

`query` is a dict of equality filters; a list value matches any of its items.
`columns` trims a read to the fields a caller needs. Every workspace router call passes
`user_id`, so tenant scoping is enforced in the same statement as the read or
write.

Table names on Supabase are kept from the original deployment (`ghostboard_*`)
so existing production rows survive upgrades cleanly. Local runs default to
persistent SQLite (`backend/.data/meridian.db`) so all missions, units, vault
records, and community items persist across restarts without external accounts.
"""
import asyncio
import copy
import json
import logging
import sqlite3
import threading
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from backend import config

logger = logging.getLogger(__name__)

Query = Dict[str, Any]
Order = Optional[Tuple[str, bool]]  # (column, descending)
Columns = Optional[Tuple[str, ...]]


def _project(rows: List[dict], columns: Columns) -> List[dict]:
    return [{k: r[k] for k in columns if k in r} for r in rows] if columns else rows


class MemoryTable:
    """Process-local table used in automated tests or explicit memory mode."""

    def __init__(self, name: str):
        self.name = name
        self._lock = threading.Lock()
        self.rows: List[dict] = []

    @staticmethod
    def _match(row: dict, query: Query) -> bool:
        return all(row.get(k) in v if isinstance(v, list) else row.get(k) == v for k, v in query.items())

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0,
                   columns: Columns = None) -> List[dict]:
        with self._lock:
            rows = [copy.deepcopy(r) for r in self.rows if self._match(r, query)]
        if order:
            col, desc = order
            rows.sort(key=lambda r: (r.get(col) is None, r.get(col)), reverse=desc)
        return _project(rows[offset: offset + limit], columns)

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    async def insert(self, doc: dict) -> dict:
        with self._lock:
            self.rows.append(copy.deepcopy(doc))
        return doc

    async def insert_many(self, docs: List[dict]) -> List[dict]:
        with self._lock:
            self.rows.extend(copy.deepcopy(d) for d in docs)
        return docs

    async def update(self, query: Query, patch: dict) -> Optional[dict]:
        updated = None
        with self._lock:
            for row in self.rows:
                if self._match(row, query):
                    row.update(copy.deepcopy(patch))
                    updated = copy.deepcopy(row)
        return updated

    async def delete(self, query: Query) -> int:
        with self._lock:
            before = len(self.rows)
            self.rows = [r for r in self.rows if not self._match(r, query)]
            return before - len(self.rows)

    async def count(self, query: Query) -> int:
        with self._lock:
            return sum(1 for r in self.rows if self._match(r, query))


class SQLiteTable:
    """Thread-safe local SQLite table storing structured JSON documents.

    Provides zero-configuration persistence across server restarts for local
    and self-hosted deployments while preserving the exact async table API.
    """

    def __init__(self, db_path: Path, name: str, lock: threading.Lock):
        self.db_path = db_path
        self.name = name
        self._lock = lock
        self._init_table()

    def _connect(self) -> sqlite3.Connection:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(self.db_path), timeout=30.0)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        return conn

    def _init_table(self) -> None:
        with self._lock:
            with self._connect() as conn:
                conn.execute(
                    f"""
                    CREATE TABLE IF NOT EXISTS "{self.name}" (
                        id TEXT PRIMARY KEY,
                        user_id TEXT,
                        project_id TEXT,
                        created_at TEXT,
                        payload TEXT NOT NULL
                    )
                    """
                )
                conn.execute(
                    f'CREATE INDEX IF NOT EXISTS "{self.name}_user_idx" ON "{self.name}" (user_id, created_at)'
                )
                conn.execute(
                    f'CREATE INDEX IF NOT EXISTS "{self.name}_project_idx" ON "{self.name}" (user_id, project_id)'
                )

    @staticmethod
    def _match(row: dict, query: Query) -> bool:
        return all(row.get(k) in v if isinstance(v, list) else row.get(k) == v for k, v in query.items())

    def _where_clause(self, query: Query) -> Tuple[str, list]:
        indexed = {"id", "user_id", "project_id", "created_at"}
        clauses, params = [], []
        for k, v in query.items():
            if k in indexed:
                if isinstance(v, list):
                    clauses.append(f'"{k}" IN ({",".join("?" * len(v))})')
                    params.extend(str(i) for i in v)
                elif v is None:
                    clauses.append(f'"{k}" IS NULL')
                else:
                    clauses.append(f'"{k}" = ?')
                    params.append(str(v))
        where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        return where, params

    def _load_filtered(self, conn: sqlite3.Connection, query: Query) -> List[dict]:
        where, params = self._where_clause(query)
        cur = conn.execute(f'SELECT payload FROM "{self.name}" {where}', params)
        rows = [json.loads(r[0]) for r in cur.fetchall()]
        return [r for r in rows if self._match(r, query)]

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0,
                   columns: Columns = None) -> List[dict]:
        def run():
            with self._lock:
                with self._connect() as conn:
                    rows = self._load_filtered(conn, query)
            if order:
                col, desc = order
                rows.sort(key=lambda r: (r.get(col) is None, r.get(col)), reverse=desc)
            return _project(rows[offset: offset + limit], columns)

        return await asyncio.to_thread(run)

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    async def insert(self, doc: dict) -> dict:
        row = copy.deepcopy(doc)
        row_id = str(row.get("id") or uuid.uuid4())
        row["id"] = row_id

        def run():
            with self._lock:
                with self._connect() as conn:
                    conn.execute(
                        f'INSERT OR REPLACE INTO "{self.name}" (id, user_id, project_id, created_at, payload) VALUES (?, ?, ?, ?, ?)',
                        (
                            row_id,
                            row.get("user_id"),
                            row.get("project_id"),
                            row.get("created_at"),
                            json.dumps(row),
                        ),
                    )

        await asyncio.to_thread(run)
        return row

    async def insert_many(self, docs: List[dict]) -> List[dict]:
        if not docs:
            return docs
        rows = []
        tuples = []
        for d in docs:
            row = copy.deepcopy(d)
            row_id = str(row.get("id") or uuid.uuid4())
            row["id"] = row_id
            rows.append(row)
            tuples.append(
                (
                    row_id,
                    row.get("user_id"),
                    row.get("project_id"),
                    row.get("created_at"),
                    json.dumps(row),
                )
            )

        def run():
            with self._lock:
                with self._connect() as conn:
                    conn.executemany(
                        f'INSERT OR REPLACE INTO "{self.name}" (id, user_id, project_id, created_at, payload) VALUES (?, ?, ?, ?, ?)',
                        tuples,
                    )

        await asyncio.to_thread(run)
        return rows

    async def update(self, query: Query, patch: dict) -> Optional[dict]:
        def run():
            updated = None
            with self._lock:
                with self._connect() as conn:
                    rows = self._load_filtered(conn, query)
                    for row in rows:
                        row.update(copy.deepcopy(patch))
                        conn.execute(
                            f'UPDATE "{self.name}" SET user_id = ?, project_id = ?, created_at = ?, payload = ? WHERE id = ?',
                            (
                                row.get("user_id"),
                                row.get("project_id"),
                                row.get("created_at"),
                                json.dumps(row),
                                str(row["id"]),
                            ),
                        )
                        updated = row
            return updated

        return await asyncio.to_thread(run)

    async def delete(self, query: Query) -> int:
        def run():
            with self._lock:
                with self._connect() as conn:
                    rows = self._load_filtered(conn, query)
                    if not rows:
                        return 0
                    ids = [(str(r["id"]),) for r in rows]
                    conn.executemany(f'DELETE FROM "{self.name}" WHERE id = ?', ids)
                    return len(ids)

        return await asyncio.to_thread(run)

    async def count(self, query: Query) -> int:
        def run():
            with self._lock:
                with self._connect() as conn:
                    return len(self._load_filtered(conn, query))

        return await asyncio.to_thread(run)


class SupabaseTable:
    """Thin async wrapper over the (synchronous) supabase-py client.

    Calls run in a worker thread so a slow database round-trip never blocks
    the event loop that is also streaming AI responses.

    The `meta` jsonb column is added by migrations/002_archon_agents.sql. Until
    that migration runs, writes retry without `meta` (logged once) so the app
    keeps working with reduced detail instead of failing every request.
    """

    def __init__(self, client, name: str, has_meta: bool = False):
        self.client = client
        self.name = name
        self.meta_supported = has_meta

    def _filtered(self, builder, query: Query):
        for k, v in query.items():
            builder = builder.in_(k, v) if isinstance(v, list) else builder.eq(k, v)
        return builder

    @staticmethod
    def _is_missing_meta(err: Exception) -> bool:
        text = str(err).lower()
        return "meta" in text and ("column" in text or "pgrst204" in text)

    def _strip_meta(self, doc: dict) -> dict:
        if self.meta_supported:
            return doc
        return {k: v for k, v in doc.items() if k != "meta"}

    def _disable_meta(self):
        if self.meta_supported:
            self.meta_supported = False
            logger.warning(
                "Table %s has no `meta` column; run backend/migrations/002_archon_agents.sql "
                "to persist dependencies, verify commands and agent routing.",
                self.name,
            )

    async def _write(self, fn, payload):
        try:
            return await asyncio.to_thread(fn, payload)
        except Exception as err:  # noqa: BLE001 - re-raised below when unrelated
            if self.meta_supported and self._is_missing_meta(err):
                self._disable_meta()
                if isinstance(payload, list):
                    payload = [self._strip_meta(p) for p in payload]
                else:
                    payload = self._strip_meta(payload)
                return await asyncio.to_thread(fn, payload)
            raise

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0,
                   columns: Columns = None) -> List[dict]:
        def run():
            q = self._filtered(self.client.table(self.name).select(",".join(columns) if columns else "*"), query)
            if order:
                q = q.order(order[0], desc=order[1])
            return q.range(offset, offset + limit - 1).execute().data or []

        return await asyncio.to_thread(run)

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    async def insert(self, doc: dict) -> dict:
        def run(payload):
            return self.client.table(self.name).insert(payload).execute()

        await self._write(run, self._strip_meta(doc))
        return doc

    async def insert_many(self, docs: List[dict]) -> List[dict]:
        if not docs:
            return docs

        def run(payload):
            # One request: the batch lands together or fails together.
            return self.client.table(self.name).insert(payload).execute()

        await self._write(run, [self._strip_meta(d) for d in docs])
        return docs

    async def update(self, query: Query, patch: dict) -> Optional[dict]:
        def run(payload):
            q = self._filtered(self.client.table(self.name).update(payload), query)
            return q.execute()

        res = await self._write(run, self._strip_meta(patch))
        return (res.data or [None])[0]

    async def delete(self, query: Query) -> int:
        def run():
            return self._filtered(self.client.table(self.name).delete(), query).execute()

        res = await asyncio.to_thread(run)
        return len(res.data or [])

    async def count(self, query: Query) -> int:
        def run():
            q = self._filtered(self.client.table(self.name).select("id", count="exact"), query)
            return q.limit(1).execute()

        res = await asyncio.to_thread(run)
        return res.count or 0


class SupabaseDocTable:
    """A table of JSON documents (`id`, `payload`, `created_at`), created by
    migrations/003_community.sql. Until that migration runs it keeps the data
    in process memory and says so in the log.

    Filtering happens here, not in SQL: these tables hold a few hundred rows.
    """

    def __init__(self, client, name: str):
        self.client = client
        self.name = name
        self._fallback: Optional[MemoryTable] = None

    async def _run(self, remote, local):
        if self._fallback is None:
            try:
                return await asyncio.to_thread(remote)
            except Exception as err:  # noqa: BLE001 - re-raised when unrelated
                if not any(code in str(err) for code in ("PGRST205", "42P01")):
                    raise
                logger.warning(
                    "Table %s does not exist; run backend/migrations/003_community.sql. "
                    "Until then it is lost whenever the server restarts.", self.name,
                )
                self._fallback = MemoryTable(self.name)
        return await local(self._fallback)

    def _load(self, query: Query) -> List[dict]:
        builder = self.client.table(self.name).select("payload")
        if "id" in query:
            builder = builder.eq("id", query["id"])
        docs = [row["payload"] for row in builder.limit(1000).execute().data or []]
        return [d for d in docs if MemoryTable._match(d, query)]

    @staticmethod
    def _row(doc: dict) -> dict:
        row = {"id": str(doc["id"]), "payload": doc}
        if doc.get("created_at"):
            row["created_at"] = doc["created_at"]
        return row

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0,
                   columns: Columns = None) -> List[dict]:
        def remote():
            docs = self._load(query)
            if order:
                col, desc = order
                docs.sort(key=lambda d: (d.get(col) is None, d.get(col)), reverse=desc)
            return _project(docs[offset: offset + limit], columns)

        return await self._run(remote, lambda t: t.find(query, order, limit, offset, columns))

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    async def insert(self, doc: dict) -> dict:
        def remote():
            self.client.table(self.name).upsert([self._row(doc)]).execute()
            return doc

        return await self._run(remote, lambda t: t.insert(doc))

    async def insert_many(self, docs: List[dict]) -> List[dict]:
        """Seeding only. Two instances can seed at once, and a second seed
        must not reset likes or comments, so existing ids are left alone."""
        def remote():
            if docs:
                self.client.table(self.name).upsert(
                    [self._row(d) for d in docs], ignore_duplicates=True).execute()
            return docs

        return await self._run(remote, lambda t: t.insert_many(docs))

    async def update(self, query: Query, patch: dict) -> Optional[dict]:
        def remote():
            updated = None
            for doc in self._load(query):
                updated = {**doc, **patch}
                self.client.table(self.name).update({"payload": updated}).eq("id", str(doc["id"])).execute()
            return updated

        return await self._run(remote, lambda t: t.update(query, patch))

    async def delete(self, query: Query) -> int:
        def remote():
            docs = self._load(query)
            for doc in docs:
                self.client.table(self.name).delete().eq("id", str(doc["id"])).execute()
            return len(docs)

        return await self._run(remote, lambda t: t.delete(query))

    async def count(self, query: Query) -> int:
        def remote():
            return len(self._load(query))

        return await self._run(remote, lambda t: t.count(query))


class Database:
    def __init__(self):
        self.backend = config.DATA_BACKEND
        if config.DATA_BACKEND == "supabase":
            from supabase import create_client

            client = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY)
            self.missions = SupabaseTable(client, "ghostboard_projects", has_meta=True)
            self.units = SupabaseTable(client, "ghostboard_tasks", has_meta=True)
            self.vault = SupabaseTable(client, "ghostboard_memory_docs")
            self.events = SupabaseTable(client, "ghostboard_ai_queries")
            self.community_posts = SupabaseDocTable(client, "meridian_community_posts")
            self.community_blueprints = SupabaseDocTable(client, "meridian_community_blueprints")
            self.community_guilds = SupabaseDocTable(client, "meridian_community_guilds")
        elif config.DATA_BACKEND == "sqlite":
            try:
                lock = threading.Lock()
                path = config.SQLITE_PATH
                self.missions = SQLiteTable(path, "missions", lock)
                self.units = SQLiteTable(path, "units", lock)
                self.vault = SQLiteTable(path, "vault", lock)
                self.events = SQLiteTable(path, "events", lock)
                self.community_posts = SQLiteTable(path, "community_posts", lock)
                self.community_blueprints = SQLiteTable(path, "community_blueprints", lock)
                self.community_guilds = SQLiteTable(path, "community_guilds", lock)
            except (OSError, sqlite3.Error) as exc:
                logger.warning("SQLite storage unavailable at %s (%s); falling back to in-memory storage.", config.SQLITE_PATH, exc)
                self.backend = "memory"
                self._init_memory()
        else:
            self._init_memory()

    def _init_memory(self):
        self.missions = MemoryTable("missions")
        self.units = MemoryTable("units")
        self.vault = MemoryTable("vault")
        self.events = MemoryTable("events")
        self.community_posts = MemoryTable("community_posts")
        self.community_blueprints = MemoryTable("community_blueprints")
        self.community_guilds = MemoryTable("community_guilds")


db = Database()
