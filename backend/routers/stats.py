"""Command Center aggregates."""
from fastapi import APIRouter, Depends

from backend.auth import get_current_user
from backend.database import db
from backend.routers.missions import serialize, unit_meta

router = APIRouter(prefix="/stats", tags=["Command Center"])


@router.get("")
async def command_center(current_user=Depends(get_current_user)):
    uid = current_user["id"]
    missions = await db.missions.find({"user_id": uid}, order=("created_at", True), limit=200)
    units = await db.units.find({"user_id": uid}, limit=5000)
    events = await db.events.find({"user_id": uid}, order=("created_at", True), limit=14)
    vault_count = await db.vault.count({"user_id": uid})

    by_mission: dict = {}
    for u in units:
        by_mission.setdefault(u.get("project_id"), []).append(u)
    serialized = [serialize(m, by_mission.get(m["id"], [])) for m in missions]

    status = {s: 0 for s in ("todo", "in_progress", "review", "done")}
    agents: dict = {}
    verdicts = {"PASS": 0, "NEEDS CHANGES": 0, "FAIL": 0}
    est = spent = 0
    for u in units:
        status[u.get("status", "todo")] = status.get(u.get("status", "todo"), 0) + 1
        meta = unit_meta(u)
        agent = meta.get("agent", "claude-code")
        agents[agent] = agents.get(agent, 0) + 1
        tokens = int(meta.get("est_tokens") or 0)
        est += tokens
        if u.get("status") == "done":
            spent += tokens
        verdict = (meta.get("review") or {}).get("verdict")
        if verdict in verdicts:
            verdicts[verdict] += 1

    return {
        "missions": len(missions),
        "active_missions": sum(1 for m in serialized if m["phase"] in ("planned", "executing")),
        "units": status,
        "units_total": len(units),
        "agents": agents,
        "tokens": {"estimated": est, "done": spent},
        "reviews": verdicts,
        "vault_docs": vault_count,
        "recent_missions": serialized[:6],
        "activity": [
            {"type": e.get("type"), "text": e.get("query"), "at": e.get("created_at")} for e in events
        ],
    }
