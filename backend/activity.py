"""Activity log. Stored in the original ai_queries table (user_id, type,
query, created_at) so no new table is needed."""
import logging
from datetime import datetime, timezone

from backend.database import db

logger = logging.getLogger(__name__)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def log_event(user_id: str, kind: str, text: str) -> None:
    try:
        await db.events.insert({"user_id": user_id, "type": kind, "query": text[:200], "created_at": now_iso()})
    except Exception as err:  # noqa: BLE001 - activity must never break a request
        logger.warning("Could not record activity %s: %s", kind, err)
