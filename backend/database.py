"""Storage layer.

Two interchangeable backends expose the same small async API:

    await table.find(query, order=("created_at", True), limit=100, offset=0)
    await table.find_one(query)
    await table.insert(doc) / insert_many(docs)
    await table.update(query, patch)  -> updated row or None
    await table.delete(query)         -> number of rows removed
    await table.count(query)

`query` is a dict of equality filters. Every router call passes `user_id`, so
tenant scoping is enforced in the same statement as the read or write.

Production runs on plain Postgres (Neon) through psycopg; development and
tests use the in-memory tables. The schema lives in backend/db/schema.sql.
"""
import asyncio
import copy
import logging
import threading
import uuid
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from backend import config

logger = logging.getLogger(__name__)

Query = Dict[str, Any]
Order = Optional[Tuple[str, bool]]  # (column, descending)


class MemoryTable:
    """Process-local table used in development and tests."""

    _lock = threading.Lock()

    def __init__(self, name: str):
        self.name = name
        self.rows: List[dict] = []

    @staticmethod
    def _match(row: dict, query: Query) -> bool:
        return all(row.get(k) == v for k, v in query.items())

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0) -> List[dict]:
        with self._lock:
            rows = [copy.deepcopy(r) for r in self.rows if self._match(r, query)]
        if order:
            col, desc = order
            rows.sort(key=lambda r: (r.get(col) is None, r.get(col)), reverse=desc)
        return rows[offset: offset + limit]

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    async def insert(self, doc: dict, ignore_conflict: bool = False) -> dict:
        with self._lock:
            if ignore_conflict and doc.get("id") is not None and any(r.get("id") == doc["id"] for r in self.rows):
                return doc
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


class PostgresTable:
    """Async wrapper over a plain Postgres table (Neon or any other Postgres).

    psycopg is synchronous, so each call runs in a worker thread and a slow
    round-trip never blocks the event loop that is also streaming AI output.
    Rows come back shaped like JSON (uuid -> str, timestamps -> ISO strings)
    so routers see the same values they always did.
    """

    def __init__(self, pool, name: str, json_cols: Tuple[str, ...] = ()):
        self.pool = pool
        self.name = name
        self.json_cols = set(json_cols)

    # -- helpers ---------------------------------------------------------
    def _in(self, col: str, value: Any) -> Any:
        from psycopg.types.json import Jsonb

        if isinstance(value, dict) or (col in self.json_cols and isinstance(value, list)):
            return Jsonb(value)
        return value

    @staticmethod
    def _out(row: dict) -> dict:
        out = {}
        for k, v in row.items():
            if isinstance(v, uuid.UUID):
                v = str(v)
            elif isinstance(v, datetime):
                v = v.astimezone(timezone.utc).isoformat() if v.tzinfo else v.isoformat()
            elif isinstance(v, date):
                v = v.isoformat()
            out[k] = v
        return out

    @staticmethod
    def _where(query: Query):
        from psycopg import sql

        if not query:
            return sql.SQL(""), []
        parts, params = [], []
        for k, v in query.items():
            if v is None:
                parts.append(sql.SQL("{} IS NULL").format(sql.Identifier(k)))
            else:
                parts.append(sql.SQL("{} = %s").format(sql.Identifier(k)))
                params.append(v)
        return sql.SQL(" WHERE ") + sql.SQL(" AND ").join(parts), params

    def _run(self, statement, params, fetch: str = "all"):
        from psycopg.rows import dict_row

        ensure_schema(self.pool)
        with self.pool.connection() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(statement, params)
                if fetch == "all":
                    return [self._out(r) for r in cur.fetchall()]
                if fetch == "one":
                    row = cur.fetchone()
                    return self._out(row) if row else None
                return cur.rowcount

    # -- public API (same as MemoryTable) ----------------------------------
    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0) -> List[dict]:
        from psycopg import sql

        where, params = self._where(query)
        stmt = sql.SQL("SELECT * FROM {}").format(sql.Identifier(self.name)) + where
        if order:
            col, desc = order
            stmt += sql.SQL(" ORDER BY {} {}").format(sql.Identifier(col), sql.SQL("DESC" if desc else "ASC"))
        stmt += sql.SQL(" LIMIT %s OFFSET %s")
        return await asyncio.to_thread(self._run, stmt, [*params, limit, offset])

    async def find_one(self, query: Query) -> Optional[dict]:
        rows = await self.find(query, limit=1)
        return rows[0] if rows else None

    def _insert_stmt(self, docs: List[dict], ignore_conflict: bool):
        from psycopg import sql

        cols = list(docs[0].keys())
        row_sql = sql.SQL("({})").format(sql.SQL(", ").join(sql.Placeholder() * len(cols)))
        stmt = sql.SQL("INSERT INTO {} ({}) VALUES {}").format(
            sql.Identifier(self.name),
            sql.SQL(", ").join(sql.Identifier(c) for c in cols),
            sql.SQL(", ").join([row_sql] * len(docs)),
        )
        if ignore_conflict:
            stmt += sql.SQL(" ON CONFLICT DO NOTHING")
        params = [self._in(c, d.get(c)) for d in docs for c in cols]
        return stmt, params

    async def insert(self, doc: dict, ignore_conflict: bool = False) -> dict:
        stmt, params = self._insert_stmt([doc], ignore_conflict)
        await asyncio.to_thread(self._run, stmt, params, "count")
        return doc

    async def insert_many(self, docs: List[dict]) -> List[dict]:
        if not docs:
            return docs
        # Every row must carry the same keys; one statement lands together or fails together.
        keys = set(docs[0].keys())
        rows = [{k: d.get(k) for k in keys} for d in docs]
        stmt, params = self._insert_stmt(rows, False)
        await asyncio.to_thread(self._run, stmt, params, "count")
        return docs

    async def update(self, query: Query, patch: dict) -> Optional[dict]:
        from psycopg import sql

        if not patch:
            return await self.find_one(query)
        sets = sql.SQL(", ").join(sql.SQL("{} = %s").format(sql.Identifier(k)) for k in patch)
        where, params = self._where(query)
        stmt = sql.SQL("UPDATE {} SET ").format(sql.Identifier(self.name)) + sets + where + sql.SQL(" RETURNING *")
        values = [self._in(k, v) for k, v in patch.items()]
        rows = await asyncio.to_thread(self._run, stmt, [*values, *params])
        return rows[0] if rows else None

    async def delete(self, query: Query) -> int:
        from psycopg import sql

        where, params = self._where(query)
        stmt = sql.SQL("DELETE FROM {}").format(sql.Identifier(self.name)) + where
        return await asyncio.to_thread(self._run, stmt, params, "count")

    async def count(self, query: Query) -> int:
        from psycopg import sql

        where, params = self._where(query)
        stmt = sql.SQL("SELECT count(*) AS n FROM {}").format(sql.Identifier(self.name)) + where
        row = await asyncio.to_thread(self._run, stmt, params, "one")
        return int(row["n"]) if row else 0


SCHEMA_FILE = Path(__file__).parent / "db" / "schema.sql"
_schema_lock = threading.Lock()
_schema_ready = False


def ensure_schema(pool) -> None:
    """Create missing tables once per process. Every statement is IF NOT EXISTS,
    so this is a no-op on a database that is already set up."""
    global _schema_ready
    if _schema_ready:
        return
    with _schema_lock:
        if _schema_ready:
            return
        with pool.connection() as conn:
            # Serialise concurrent cold starts so two CREATE TABLEs never race.
            conn.execute("SELECT pg_advisory_lock(727001)")
            try:
                conn.execute(SCHEMA_FILE.read_text())
            finally:
                conn.execute("SELECT pg_advisory_unlock(727001)")
        _schema_ready = True


def make_pool(url: str):
    """Small, lazily opened pool. Serverless instances are short lived, so keep
    few connections and check each one before use (Neon closes idle ones).
    prepare_threshold=None keeps it working behind Neon's pooled (PgBouncer) URL."""
    import atexit

    from psycopg_pool import ConnectionPool

    pool = ConnectionPool(
        url,
        min_size=0,
        max_size=4,
        max_idle=60,
        kwargs={"autocommit": True, "prepare_threshold": None},
        check=ConnectionPool.check_connection,
        open=True,
        timeout=15,
    )
    atexit.register(pool.close)
    return pool


TABLES = {
    # attribute: (table name, jsonb columns)
    "missions": ("missions", ("meta",)),
    "units": ("units", ("meta",)),
    "vault": ("vault_docs", ()),
    "events": ("activity", ()),
    "posts": ("community_posts", ("author",)),
    "comments": ("community_comments", ()),
    "reactions": ("community_reactions", ()),
    "blueprints": ("community_blueprints", ()),
}


class Database:
    def __init__(self):
        if config.DATA_BACKEND == "postgres":
            pool = make_pool(config.DATABASE_URL)
            for attr, (name, json_cols) in TABLES.items():
                setattr(self, attr, PostgresTable(pool, name, json_cols))
        else:
            for attr, (name, _) in TABLES.items():
                setattr(self, attr, MemoryTable(name))
        self.backend = config.DATA_BACKEND


db = Database()
