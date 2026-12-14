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

Table names are kept from the original deployment (ghostboard_*) so existing
rows survive the product pivot: old projects become missions, old tasks
become work units.
"""
import asyncio
import copy
import logging
import threading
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
            builder = builder.eq(k, v)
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
                "to persist dependencies, verify commands and agent routing.", self.name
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

    async def find(self, query: Query, order: Order = None, limit: int = 100, offset: int = 0) -> List[dict]:
        def run():
            q = self._filtered(self.client.table(self.name).select("*"), query)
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


class Database:
    def __init__(self):
        if config.DATA_BACKEND == "supabase":
            from supabase import create_client

            client = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY)
            self.missions = SupabaseTable(client, "ghostboard_projects", has_meta=True)
            self.units = SupabaseTable(client, "ghostboard_tasks", has_meta=True)
            self.vault = SupabaseTable(client, "ghostboard_memory_docs")
            self.events = SupabaseTable(client, "ghostboard_ai_queries")
        else:
            self.missions = MemoryTable("missions")
            self.units = MemoryTable("units")
            self.vault = MemoryTable("vault")
            self.events = MemoryTable("events")
        self.backend = config.DATA_BACKEND


db = Database()
