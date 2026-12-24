"""Context Vault: the documents agents are grounded in (ADRs, conventions,
API notes, runbooks). Stored in the original memory_docs table."""
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from backend import retrieval
from backend.activity import log_event, now_iso
from backend.auth import get_current_user
from backend.database import db

router = APIRouter(prefix="/vault", tags=["Context Vault"])

KINDS = {"text", "adr", "convention", "api", "runbook", "code", "url", "agents"}


class DocIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    content: str = Field(min_length=1, max_length=120_000)
    kind: str = "text"
    mission_id: Optional[str] = None


class SearchIn(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    mission_id: Optional[str] = None
    limit: int = Field(default=5, ge=1, le=20)


def serialize(d: dict, score: Optional[float] = None) -> dict:
    out = {
        "id": d["id"],
        "title": d.get("title", ""),
        "content": d.get("content", ""),
        "kind": d.get("source_type", "text"),
        "mission_id": d.get("project_id"),
        "words": d.get("word_count") or len(d.get("content", "").split()),
        "created_at": d.get("created_at"),
    }
    if score is not None:
        out["score"] = score
    return out


async def user_docs(user_id: str, mission_id: Optional[str] = None, limit: int = 500) -> list:
    """All of a user's docs; with a mission id, that mission's docs plus the
    global (unscoped) ones, since conventions usually apply everywhere."""
    docs = await db.vault.find({"user_id": user_id}, order=("created_at", True), limit=limit)
    if mission_id:
        docs = [d for d in docs if d.get("project_id") in (mission_id, None, "")]
    return docs


@router.get("")
async def list_docs(mission_id: Optional[str] = None, current_user=Depends(get_current_user)):
    return [serialize(d) for d in await user_docs(current_user["id"], mission_id)]


@router.get("/export", response_class=PlainTextResponse)
async def export_vault(mission_id: Optional[str] = None, current_user=Depends(get_current_user)):
    """Export all vault documents as a single structured Markdown archive."""
    docs = await user_docs(current_user["id"], mission_id)
    sections = ["# Meridian Context Vault Export", "", f"Exported {len(docs)} record(s).", ""]
    for d in docs:
        sections += [
            "---",
            "",
            f"## {d.get('title', 'Untitled')} (`{d.get('source_type', 'text')}`)",
            "",
            d.get("content", ""),
            "",
        ]
    return PlainTextResponse("\n".join(sections), media_type="text/markdown")


@router.post("", status_code=201)
async def create_doc(data: DocIn, current_user=Depends(get_current_user)):
    if data.kind not in KINDS:
        raise HTTPException(status_code=422, detail=f"kind must be one of {sorted(KINDS)}")
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "title": data.title.strip(),
        "content": data.content,
        "source_type": data.kind,
        "project_id": data.mission_id or None,
        "word_count": len(data.content.split()),
        "created_at": now_iso(),
    }
    await db.vault.insert(doc)
    await log_event(current_user["id"], "vault.added", doc["title"])
    return serialize(doc)


@router.put("/{doc_id}")
async def update_doc(doc_id: str, data: DocIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    if data.kind not in KINDS:
        raise HTTPException(status_code=422, detail=f"kind must be one of {sorted(KINDS)}")
    if not await db.vault.find_one({"id": doc_id, "user_id": uid}):
        raise HTTPException(status_code=404, detail="Document not found")
    patch = {
        "title": data.title.strip(),
        "content": data.content,
        "source_type": data.kind,
        "project_id": data.mission_id or None,
        "word_count": len(data.content.split()),
    }
    updated = await db.vault.update({"id": doc_id, "user_id": uid}, patch)
    return serialize(updated or {"id": doc_id, **patch})


@router.delete("/{doc_id}")
async def delete_doc(doc_id: str, current_user=Depends(get_current_user)):
    removed = await db.vault.delete({"id": doc_id, "user_id": current_user["id"]})
    if not removed:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": True}


@router.post("/search")
async def search_docs(data: SearchIn, current_user=Depends(get_current_user)):
    docs = await user_docs(current_user["id"], data.mission_id)
    ranked = retrieval.rank(data.query, docs, data.limit)
    return {"results": [serialize(d, s) for s, d in ranked], "searched": len(docs)}
