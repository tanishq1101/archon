"""Missions: an intent, its compiled spec, and the work graph built from it."""
import asyncio
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from backend import graph
from backend.activity import log_event, now_iso
from backend.auth import get_current_user
from backend.database import db

router = APIRouter(prefix="/missions", tags=["Missions"])

# Everything a list or a dashboard needs; the agent brief is the bulky part.
UNIT_SUMMARY = ("id", "project_id", "title", "status", "priority", "story_points", "sprint", "type", "created_at", "meta")

AUTONOMY = {"supervised", "assisted", "autonomous"}


class MissionCreate(BaseModel):
    intent: str = Field(min_length=3, max_length=6000)
    title: str = Field(default="", max_length=120)
    stack: List[str] = []
    constraints: str = Field(default="", max_length=3000)
    autonomy: str = "supervised"
    repo: str = Field(default="", max_length=300)
    budget_tokens: int = Field(default=1_500_000, ge=0, le=100_000_000)


class MissionUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = Field(default=None, max_length=600)
    spec: Optional[str] = Field(default=None, max_length=60_000)
    stack: Optional[List[str]] = None
    constraints: Optional[str] = Field(default=None, max_length=3000)
    autonomy: Optional[str] = None
    repo: Optional[str] = Field(default=None, max_length=300)
    budget_tokens: Optional[int] = Field(default=None, ge=0, le=100_000_000)


# ------------------------------------------------------------------ helpers

def unit_meta(u: dict) -> dict:
    meta = u.get("meta")
    if not isinstance(meta, dict):
        meta = {}
        u["meta"] = meta
    return meta


def stamp_status(meta: dict, old: Optional[str], new: str) -> None:
    """Record lifecycle timestamps on a unit's meta when its status changes.

    started_at is set the first time a unit leaves the queue and kept after
    that; completed_at tracks the latest time it reached done and is cleared
    if it is reopened. Together they give real cycle time per unit.
    """
    if old == new:
        return
    now = now_iso()
    if new in ("in_progress", "review", "done") and not meta.get("started_at"):
        meta["started_at"] = now
    if new == "done":
        meta["completed_at"] = now
    elif old == "done":
        meta.pop("completed_at", None)


def phase(mission: dict, units: List[dict]) -> str:
    if units and all(u.get("status") == "done" for u in units):
        return "shipped"
    if any(u.get("status") in ("in_progress", "review", "done") for u in units):
        return "executing"
    if units:
        return "planned"
    if mission.get("ai_blueprint"):
        return "specced"
    return "draft"


def progress(units: List[dict]) -> dict:
    total = len(units)
    done = sum(1 for u in units if u.get("status") == "done")
    est = sum(int(unit_meta(u).get("est_tokens") or 0) for u in units)
    spent = sum(
        int(unit_meta(u).get("actual_tokens") or unit_meta(u).get("est_tokens") or 0)
        for u in units
        if u.get("status") == "done"
    )
    actual = sum(int(unit_meta(u).get("actual_tokens") or 0) for u in units)
    return {
        "total": total,
        "done": done,
        "running": sum(1 for u in units if u.get("status") == "in_progress"),
        "review": sum(1 for u in units if u.get("status") == "review"),
        "percent": round(100 * done / total) if total else 0,
        "est_tokens": est,
        "done_tokens": spent,
        "actual_tokens": actual,
    }


def serialize(mission: dict, units: Optional[List[dict]] = None) -> dict:
    units = units or []
    meta = mission.get("meta") if isinstance(mission.get("meta"), dict) else {}
    return {
        "id": mission["id"],
        "title": mission.get("title") or "Untitled mission",
        "description": mission.get("description") or "",
        "intent": mission.get("idea") or "",
        "spec": mission.get("ai_blueprint") or "",
        "stack": mission.get("tech_stack") or [],
        "constraints": meta.get("constraints", ""),
        "autonomy": meta.get("autonomy", "supervised"),
        "repo": meta.get("repo", ""),
        "budget_tokens": meta.get("budget_tokens", 1_500_000),
        "phase": phase(mission, units),
        "progress": progress(units),
        "created_at": mission.get("created_at"),
        "updated_at": meta.get("updated_at") or mission.get("created_at"),
    }


def summary(mission: dict, units: Optional[List[dict]] = None) -> dict:
    """A mission for lists: the same shape without the full spec text."""
    out = serialize(mission, units)
    out["has_spec"] = bool(out.pop("spec"))
    return out


async def get_owned(mission_id: str, user_id: str) -> dict:
    mission = await db.missions.find_one({"id": mission_id, "user_id": user_id})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    return mission


async def load_units(mission_id: str, user_id: str) -> List[dict]:
    units = await db.units.find({"user_id": user_id, "project_id": mission_id}, order=("created_at", False), limit=500)
    # Backfill stable keys for units created before the work-graph model.
    used = {unit_meta(u).get("key") for u in units}
    n = 1
    writes = []
    for u in units:
        meta = unit_meta(u)
        if not meta.get("key"):
            while f"U{n}" in used:
                n += 1
            meta["key"] = f"U{n}"
            used.add(meta["key"])
            meta.setdefault("depends_on", [])
            writes.append(db.units.update({"id": u["id"], "user_id": user_id}, {"meta": meta}))
    await asyncio.gather(*writes)
    return units


async def load_mission(mission_id: str, user_id: str) -> tuple:
    """The mission and its units, read together. Raises 404 when not owned."""
    return await asyncio.gather(get_owned(mission_id, user_id), load_units(mission_id, user_id))


def in_order(units: List[dict]) -> List[dict]:
    """Serialized units, by wave and then by key (U2 before U10)."""
    def position(u):
        key = str(unit_meta(u).get("key") or "")
        return (u.get("sprint") or 1, len(key), key)
    return [serialize_unit(u) for u in sorted(units, key=position)]


async def recompute_waves(units: List[dict], user_id: str) -> List[dict]:
    """Re-derive waves for a mission's units, saving only the rows that moved."""
    before = {u["id"]: list(unit_meta(u).get("depends_on") or []) for u in units}
    graph.sanitize(units)
    waves = graph.compute_waves(units)
    writes = []
    for u in units:
        wave = waves.get(unit_meta(u)["key"], 1)
        if u.get("sprint") != wave or before[u["id"]] != u["meta"]["depends_on"]:
            u["sprint"] = wave
            writes.append(db.units.update({"id": u["id"], "user_id": user_id}, {"sprint": wave, "meta": u["meta"]}))
    await asyncio.gather(*writes)
    return units


def serialize_unit(u: dict) -> dict:
    meta = unit_meta(u)
    return {
        "id": u["id"],
        "mission_id": u.get("project_id"),
        "key": meta.get("key"),
        "title": u.get("title", ""),
        "brief": u.get("description", ""),
        "status": u.get("status", "todo"),
        "risk": u.get("priority", "medium"),
        "complexity": u.get("story_points", 3),
        "wave": u.get("sprint", 1),
        "lane": {"feature": "build", "chore": "infra", "research": "spike", "bug": "fix"}.get(u.get("type"), "build"),
        "agent": meta.get("agent", "claude-code"),
        "files": meta.get("files", []),
        "acceptance": meta.get("acceptance", []),
        "verify": meta.get("verify", []),
        "depends_on": meta.get("depends_on", []),
        "est_tokens": meta.get("est_tokens", 0),
        "actual_tokens": meta.get("actual_tokens", 0),
        "review": meta.get("review"),
        "started_at": meta.get("started_at"),
        "completed_at": meta.get("completed_at"),
        "blocked_by": u.get("blocked_by", []),
        "ready": u.get("ready", False),
        "created_at": u.get("created_at"),
    }


def handoff_markdown(mission: dict, units: List[dict]) -> str:
    m = serialize(mission, units)
    ordered = sorted(units, key=lambda u: (u.get("sprint", 1), unit_meta(u).get("key", "")))
    out = [f"# Mission: {m['title']}", "", m["description"], "", "> Generated by Meridian. Execute units wave by wave; "
           "units in the same wave can run in parallel.", "", "---", "", m["spec"] or "_No spec compiled yet._", "", "---", "",
           "# Work units", ""]
    for u in ordered:
        s = serialize_unit(u)
        out += [
            f"## {s['key']} · {s['title']}",
            f"Wave {s['wave']} · agent `{s['agent']}` · risk {s['risk']} · complexity {s['complexity']}"
            + (f" · depends on {', '.join(s['depends_on'])}" if s["depends_on"] else ""),
            "",
            s["brief"],
            "",
        ]
        if s["files"]:
            out += ["**Files:** " + ", ".join(f"`{f}`" for f in s["files"]), ""]
        if s["acceptance"]:
            out += ["**Acceptance:**"] + [f"- [ ] {a}" for a in s["acceptance"]] + [""]
        if s["verify"]:
            out += ["**Verify:**", "```bash", *s["verify"], "```", ""]
    return "\n".join(out)


# ------------------------------------------------------------------ routes

@router.get("")
async def list_missions(current_user=Depends(get_current_user)):
    uid = current_user["id"]
    missions, units = await asyncio.gather(
        db.missions.find({"user_id": uid}, order=("created_at", True), limit=200),
        db.units.find({"user_id": uid}, limit=5000, columns=UNIT_SUMMARY),
    )
    by_mission: dict = {}
    for u in units:
        by_mission.setdefault(u.get("project_id"), []).append(u)
    return [summary(m, by_mission.get(m["id"], [])) for m in missions]


@router.post("", status_code=201)
async def create_mission(data: MissionCreate, current_user=Depends(get_current_user)):
    if data.autonomy not in AUTONOMY:
        raise HTTPException(status_code=422, detail=f"autonomy must be one of {sorted(AUTONOMY)}")
    now = now_iso()
    mission = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "title": data.title.strip() or "Untitled mission",
        "description": "",
        "idea": data.intent.strip(),
        "ai_blueprint": "",
        "tech_stack": [s.strip() for s in data.stack if s.strip()][:20],
        "status": "draft",
        "created_at": now,
        "meta": {
            "constraints": data.constraints,
            "autonomy": data.autonomy,
            "repo": data.repo,
            "budget_tokens": data.budget_tokens,
            "updated_at": now,
        },
    }
    await db.missions.insert(mission)
    await log_event(current_user["id"], "mission.created", mission["title"])
    return serialize(mission)


@router.get("/{mission_id}")
async def get_mission(mission_id: str, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission, units = await load_mission(mission_id, uid)
    graph.annotate_states(units)
    return {
        "mission": serialize(mission, units),
        "units": in_order(units),
        "critical_path": graph.critical_path(units),
        "collisions": graph.file_collisions(units),
    }


@router.put("/{mission_id}")
async def update_mission(mission_id: str, data: MissionUpdate, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission, units = await load_mission(mission_id, uid)
    if data.autonomy is not None and data.autonomy not in AUTONOMY:
        raise HTTPException(status_code=422, detail=f"autonomy must be one of {sorted(AUTONOMY)}")
    patch: dict = {}
    if data.title is not None:
        patch["title"] = data.title.strip() or mission.get("title")
    if data.description is not None:
        patch["description"] = data.description
    if data.spec is not None:
        patch["ai_blueprint"] = data.spec
    if data.stack is not None:
        patch["tech_stack"] = [s.strip() for s in data.stack if s.strip()][:20]
    meta = dict(mission.get("meta") or {})
    for field in ("constraints", "autonomy", "repo", "budget_tokens"):
        value = getattr(data, field)
        if value is not None:
            meta[field] = value
    meta["updated_at"] = now_iso()
    patch["meta"] = meta
    updated = await db.missions.update({"id": mission_id, "user_id": uid}, patch) or {**mission, **patch}
    return serialize(updated, units)


@router.delete("/{mission_id}")
async def delete_mission(mission_id: str, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission = await get_owned(mission_id, uid)
    await db.units.delete({"user_id": uid, "project_id": mission_id})
    # Detach vault records first: the foreign key would otherwise delete them.
    await db.vault.update({"user_id": uid, "project_id": mission_id}, {"project_id": None})
    await db.missions.delete({"id": mission_id, "user_id": uid})
    await log_event(uid, "mission.deleted", mission.get("title", ""))
    return {"deleted": True}


@router.get("/{mission_id}/handoff", response_class=PlainTextResponse)
async def mission_handoff(mission_id: str, current_user=Depends(get_current_user)):
    """The whole mission as one markdown file an agent can be pointed at."""
    uid = current_user["id"]
    mission, units = await load_mission(mission_id, uid)
    return PlainTextResponse(handoff_markdown(mission, units), media_type="text/markdown")


@router.post("/{mission_id}/dispatch-wave")
async def dispatch_ready_wave(mission_id: str, current_user=Depends(get_current_user)):
    """Advance all ready units in the earliest active wave to in_progress and return a wave brief."""
    uid = current_user["id"]
    mission, units = await load_mission(mission_id, uid)
    graph.annotate_states(units)
    ready = [u for u in units if u.get("ready")]
    if not ready:
        raise HTTPException(status_code=409, detail="No ready units available to dispatch right now.")
    target_wave = min(int(u.get("sprint") or 1) for u in ready)
    batch = [u for u in ready if int(u.get("sprint") or 1) == target_wave]
    keys = [unit_meta(u).get("key", "") for u in batch]
    for u in batch:
        stamp_status(unit_meta(u), u.get("status"), "in_progress")
        u["status"] = "in_progress"
    await asyncio.gather(*(
        db.units.update({"id": u["id"], "user_id": uid}, {"status": "in_progress", "meta": unit_meta(u)}) for u in batch
    ))
    await log_event(uid, "unit.in_progress", f"Dispatched Wave {target_wave}: {', '.join(keys)}")
    graph.annotate_states(units)
    return {
        "wave": target_wave,
        "dispatched": keys,
        "handoff": handoff_markdown(mission, batch),
        "units": in_order(units),
    }


@router.post("/{mission_id}/duplicate", status_code=201)
async def duplicate_mission(mission_id: str, current_user=Depends(get_current_user)):
    """Clone an existing mission charter and its work graph into a fresh copy."""
    uid = current_user["id"]
    orig, orig_units = await load_mission(mission_id, uid)
    now = now_iso()
    new_id = str(uuid.uuid4())
    meta = dict(orig.get("meta") or {})
    meta["updated_at"] = now
    clone = {
        "id": new_id,
        "user_id": uid,
        "title": f"{orig.get('title') or 'Mission'} (Copy)"[:120],
        "description": orig.get("description") or "",
        "idea": orig.get("idea") or "",
        "ai_blueprint": orig.get("ai_blueprint") or "",
        "tech_stack": list(orig.get("tech_stack") or []),
        "status": "planned" if orig_units else ("specced" if orig.get("ai_blueprint") else "draft"),
        "created_at": now,
        "meta": meta,
    }
    await db.missions.insert(clone)
    new_units = []
    for u in orig_units:
        umeta = dict(unit_meta(u))
        umeta.pop("review", None)
        umeta.pop("started_at", None)
        umeta.pop("completed_at", None)
        umeta["actual_tokens"] = 0
        new_units.append({
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "project_id": new_id,
            "title": u.get("title", ""),
            "description": u.get("description", ""),
            "status": "todo",
            "priority": u.get("priority", "medium"),
            "story_points": u.get("story_points", 3),
            "sprint": u.get("sprint", 1),
            "type": u.get("type", "feature"),
            "created_at": now,
            "meta": umeta,
        })
    if new_units:
        await db.units.insert_many(new_units)
    await log_event(uid, "mission.created", f"Duplicated: {clone['title']}")
    return serialize(clone, new_units)

