"""Work units: agent-sized pieces of a mission, linked by dependencies.

Column mapping onto the original tasks table (kept so existing rows survive):
    description  -> agent brief          priority     -> risk
    story_points -> complexity           sprint       -> execution wave (derived)
    type         -> lane                 meta (jsonb) -> key, deps, files, checks, agent
Status values are unchanged: todo | in_progress | review | done.
"""
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from backend import graph
from backend.activity import log_event, now_iso
from backend.auth import get_current_user
from backend.database import db
from backend.routers.missions import get_owned, load_units, recompute_waves, serialize_unit, stamp_status, unit_meta

router = APIRouter(prefix="/units", tags=["Work units"])

STATUSES = {"todo", "in_progress", "review", "done"}
RISKS = {"low", "medium", "high", "critical"}
LANES = {"build": "feature", "infra": "chore", "spike": "research", "fix": "bug"}
AGENTS = {"claude-code", "codex", "cursor", "human"}
COMPLEXITY = {1, 2, 3, 5, 8, 13}


class UnitCreate(BaseModel):
    mission_id: str
    title: str = Field(min_length=2, max_length=120)
    brief: str = Field(default="", max_length=8000)
    risk: str = "medium"
    complexity: int = 3
    lane: str = "build"
    agent: str = "claude-code"
    files: List[str] = []
    acceptance: List[str] = []
    verify: List[str] = []
    depends_on: List[str] = []
    est_tokens: int = Field(default=60_000, ge=0, le=5_000_000)


class UnitUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    brief: Optional[str] = Field(default=None, max_length=8000)
    status: Optional[str] = None
    risk: Optional[str] = None
    complexity: Optional[int] = None
    lane: Optional[str] = None
    agent: Optional[str] = None
    files: Optional[List[str]] = None
    acceptance: Optional[List[str]] = None
    verify: Optional[List[str]] = None
    depends_on: Optional[List[str]] = None
    est_tokens: Optional[int] = Field(default=None, ge=0, le=5_000_000)
    actual_tokens: Optional[int] = Field(default=None, ge=0, le=5_000_000)


def validate(data) -> None:
    if getattr(data, "status", None) is not None and data.status not in STATUSES:
        raise HTTPException(status_code=422, detail=f"status must be one of {sorted(STATUSES)}")
    if data.risk is not None and data.risk not in RISKS:
        raise HTTPException(status_code=422, detail=f"risk must be one of {sorted(RISKS)}")
    if data.lane is not None and data.lane not in LANES:
        raise HTTPException(status_code=422, detail=f"lane must be one of {sorted(LANES)}")
    if data.agent is not None and data.agent not in AGENTS:
        raise HTTPException(status_code=422, detail=f"agent must be one of {sorted(AGENTS)}")
    if data.complexity is not None and data.complexity not in COMPLEXITY:
        raise HTTPException(status_code=422, detail=f"complexity must be one of {sorted(COMPLEXITY)}")


def clean_list(items: List[str], limit: int = 20, length: int = 300) -> List[str]:
    return [str(i).strip()[:length] for i in items if str(i).strip()][:limit]


async def owned_unit(unit_id: str, user_id: str) -> dict:
    unit = await db.units.find_one({"id": unit_id, "user_id": user_id})
    if not unit:
        raise HTTPException(status_code=404, detail="Unit not found")
    return unit


async def mission_view(mission_id: str, user_id: str, unit_id: str) -> dict:
    units = await load_units(mission_id, user_id)
    graph.annotate_states(units)
    for u in units:
        if u["id"] == unit_id:
            return serialize_unit(u)
    raise HTTPException(status_code=404, detail="Unit not found")


@router.get("")
async def list_units(mission_id: Optional[str] = None, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    if mission_id:
        await get_owned(mission_id, uid)
        units = await load_units(mission_id, uid)
    else:
        units = await db.units.find({"user_id": uid}, order=("created_at", True), limit=1000)
    graph.annotate_states(units)
    return [serialize_unit(u) for u in units]


@router.post("", status_code=201)
async def create_unit(data: UnitCreate, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    validate(data)
    await get_owned(data.mission_id, uid)
    existing = await load_units(data.mission_id, uid)
    keys = {unit_meta(u).get("key") for u in existing}
    n = len(existing) + 1
    while f"U{n}" in keys:
        n += 1
    unit = {
        "id": str(uuid.uuid4()),
        "user_id": uid,
        "project_id": data.mission_id,
        "title": data.title.strip(),
        "description": data.brief,
        "status": "todo",
        "priority": data.risk,
        "story_points": data.complexity,
        "sprint": 1,
        "type": LANES[data.lane],
        "created_at": now_iso(),
        "meta": {
            "key": f"U{n}",
            "agent": data.agent,
            "files": clean_list(data.files),
            "acceptance": clean_list(data.acceptance),
            "verify": clean_list(data.verify),
            "depends_on": [d for d in data.depends_on if d in keys],
            "est_tokens": data.est_tokens,
            "actual_tokens": 0,
        },
    }
    await db.units.insert(unit)
    await recompute_waves(data.mission_id, uid)
    await log_event(uid, "unit.created", f"{unit['meta']['key']} {unit['title']}")
    return await mission_view(data.mission_id, uid, unit["id"])


@router.patch("/{unit_id}")
async def update_unit(unit_id: str, data: UnitUpdate, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    validate(data)
    unit = await owned_unit(unit_id, uid)
    meta = dict(unit_meta(unit))
    patch: dict = {}
    if data.title is not None:
        patch["title"] = data.title.strip()
    if data.brief is not None:
        patch["description"] = data.brief
    if data.status is not None:
        patch["status"] = data.status
        stamp_status(meta, unit.get("status"), data.status)
    if data.risk is not None:
        patch["priority"] = data.risk
    if data.complexity is not None:
        patch["story_points"] = data.complexity
    if data.lane is not None:
        patch["type"] = LANES[data.lane]
    if data.agent is not None:
        meta["agent"] = data.agent
    for field in ("files", "acceptance", "verify"):
        value = getattr(data, field)
        if value is not None:
            meta[field] = clean_list(value)
    if data.est_tokens is not None:
        meta["est_tokens"] = data.est_tokens
    if data.actual_tokens is not None:
        meta["actual_tokens"] = data.actual_tokens
    deps_changed = data.depends_on is not None and data.depends_on != meta.get("depends_on")
    if data.depends_on is not None:
        siblings = await load_units(unit.get("project_id"), uid)
        known = {unit_meta(u).get("key") for u in siblings} - {meta.get("key")}
        new_deps = list(dict.fromkeys(str(d) for d in data.depends_on if str(d) in known))
        if graph.creates_cycle(siblings, meta.get("key"), new_deps):
            raise HTTPException(status_code=422, detail="That dependency would create a cycle.")
        meta["depends_on"] = new_deps
    patch["meta"] = meta
    await db.units.update({"id": unit_id, "user_id": uid}, patch)

    mission_id = unit.get("project_id")
    if deps_changed:
        await recompute_waves(mission_id, uid)
    if data.status is not None and data.status != unit.get("status"):
        await log_event(uid, f"unit.{data.status}", f"{meta.get('key', '')} {patch.get('title', unit.get('title', ''))}")
    return await mission_view(mission_id, uid, unit_id)


@router.delete("/{unit_id}")
async def delete_unit(unit_id: str, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    unit = await owned_unit(unit_id, uid)
    key = unit_meta(unit).get("key")
    mission_id = unit.get("project_id")
    await db.units.delete({"id": unit_id, "user_id": uid})
    # Detach the removed unit from anything that depended on it.
    for other in await load_units(mission_id, uid):
        meta = unit_meta(other)
        if key in meta.get("depends_on", []):
            meta["depends_on"] = [d for d in meta["depends_on"] if d != key]
            await db.units.update({"id": other["id"], "user_id": uid}, {"meta": meta})
    await recompute_waves(mission_id, uid)
    return {"deleted": True}
