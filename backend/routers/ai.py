"""AI endpoints. Streaming routes speak OpenAI-style SSE so the client has one
parser; structured routes (decompose) return validated JSON."""
import asyncio
import json
import logging
import uuid
from typing import AsyncIterator, Callable, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from backend import ai_engine, graph, policy, retrieval
from backend.activity import log_event, now_iso
from backend.auth import get_current_user
from backend.database import db
from backend.rate_limit import limiter
from backend.routers.missions import get_owned, in_order, load_mission, load_units, serialize, stamp_status, unit_meta
from backend.routers.units import AGENTS, COMPLEXITY, LANES, RISKS
from backend.routers.vault import user_docs

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["AI"])


class RefineIn(BaseModel):
    intent: str = Field(min_length=3, max_length=6000)


class SpecIn(BaseModel):
    mission_id: str


class DecomposeIn(BaseModel):
    mission_id: str
    replace: bool = True
    # True: server-sent events, one {"planned": title} per unit as the model
    # writes it, then {"plan": {...}} with the saved graph.
    stream: bool = False


class ReviewIn(BaseModel):
    diff: str = Field(min_length=1, max_length=120_000)
    criteria: str = Field(default="", max_length=8000)
    unit_id: Optional[str] = None


class AskIn(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    mission_id: Optional[str] = None


class ContextIn(BaseModel):
    mission_id: Optional[str] = None


def sse_response(gen: AsyncIterator[str]) -> StreamingResponse:
    return StreamingResponse(gen, media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


async def tee(source: AsyncIterator[str], on_complete: Callable[[str], object]) -> AsyncIterator[str]:
    """Pass SSE through to the client while collecting the text, then hand the
    full text to `on_complete` (used to persist results server-side, so a
    closed tab does not lose a finished spec or review)."""
    parts: List[str] = []
    failed = False
    async for line in source:
        if line.startswith("data: ") and not line.startswith("data: [DONE]"):
            try:
                payload = json.loads(line[6:])
                if payload.get("error"):
                    failed = True
                parts.append(payload.get("choices", [{}])[0].get("delta", {}).get("content") or "")
            except (ValueError, IndexError, AttributeError):
                pass
        yield line
    text = "".join(parts).strip()
    if text and not failed:
        try:
            await on_complete(text)
        except Exception as err:  # noqa: BLE001
            logger.error("Persisting AI result failed: %s", err)


def parse_spec_header(text: str) -> tuple:
    """`# Title` then a one-line summary, per the SPEC prompt contract."""
    title, summary = "", ""
    lines = [l.strip() for l in text.splitlines()]
    for i, line in enumerate(lines):
        if line.startswith("# ") and not title:
            title = line[2:].strip()[:120]
            for nxt in lines[i + 1:]:
                if nxt and not nxt.startswith("#"):
                    summary = nxt[:600]
                    break
                if nxt.startswith("#"):
                    break
            break
    return title, summary


@router.post("/refine")
@limiter.limit("20/minute")
async def refine(request: Request, data: RefineIn, current_user=Depends(get_current_user)):
    messages = [{"role": "system", "content": ai_engine.SYSTEM["refine"]},
                {"role": "user", "content": data.intent}]
    return sse_response(ai_engine.stream("refine", messages, {"intent": data.intent}))


@router.post("/spec")
@limiter.limit("10/minute")
async def compile_spec(request: Request, data: SpecIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission, docs = await asyncio.gather(get_owned(data.mission_id, uid), user_docs(uid, data.mission_id))
    m = serialize(mission)
    grounding = retrieval.rank(m["intent"], docs, 3)
    vault = "\n\n".join(f"[{d['title']}]\n{d.get('content', '')[:1500]}" for _, d in grounding)
    user_msg = (
        f"Intent:\n{m['intent']}\n\nPreferred stack: {', '.join(m['stack']) or 'not specified'}\n"
        f"Constraints: {m['constraints'] or 'none given'}\nAgent autonomy: {m['autonomy']}\n"
        + (f"\nRelevant team context from the vault:\n{vault}\n" if vault else "")
    )
    messages = [{"role": "system", "content": ai_engine.SYSTEM["spec"]}, {"role": "user", "content": user_msg}]

    async def save(text: str):
        title, summary = parse_spec_header(text)
        meta = dict(mission.get("meta") or {})
        meta["updated_at"] = now_iso()
        patch = {"ai_blueprint": text, "description": summary, "status": "specced", "meta": meta}
        if title and (not mission.get("title") or mission.get("title") == "Untitled mission"):
            patch["title"] = title
        await db.missions.update({"id": data.mission_id, "user_id": uid}, patch)
        await log_event(uid, "mission.specced", patch.get("title") or mission.get("title", ""))

    mock = {
        "intent": m["intent"],
        "stack": m["stack"],
        "constraints": m["constraints"],
        "autonomy": m["autonomy"],
        "title": m["title"] if m["title"] != "Untitled mission" else "",
        "vault_docs": [d for _, d in grounding],
    }
    return sse_response(tee(ai_engine.stream("spec", messages, mock), save))


def _coerce_unit(raw: dict) -> dict:
    def pick(value, allowed, default):
        return value if value in allowed else default

    def as_list(value):
        if isinstance(value, str):
            value = [value]
        return [str(v).strip()[:300] for v in (value or []) if str(v).strip()][:20]

    try:
        complexity = int(raw.get("complexity") or raw.get("story_points") or 3)
    except (TypeError, ValueError):
        complexity = 3
    complexity = min(COMPLEXITY, key=lambda c: abs(c - complexity))
    try:
        est = max(0, min(5_000_000, int(raw.get("est_tokens") or 0))) or complexity * 22000 + 18000
    except (TypeError, ValueError):
        est = complexity * 22000 + 18000
    return {
        "title": str(raw.get("title") or "Untitled unit").strip()[:120],
        "brief": str(raw.get("brief") or raw.get("description") or "").strip()[:8000],
        "risk": pick(str(raw.get("risk") or raw.get("priority") or "").lower(), RISKS, "medium"),
        "lane": pick(str(raw.get("lane") or "").lower(), LANES, "build"),
        "agent": pick(str(raw.get("agent") or "").lower(), AGENTS, "claude-code"),
        "complexity": complexity,
        "meta": {
            "key": str(raw.get("key") or "").strip(),
            "depends_on": raw.get("depends_on") or [],
            "files": as_list(raw.get("files")),
            "acceptance": as_list(raw.get("acceptance")),
            "verify": as_list(raw.get("verify")),
            "est_tokens": est,
        },
    }


@router.post("/decompose")
@limiter.limit("6/minute")
async def decompose(request: Request, data: DecomposeIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission = await get_owned(data.mission_id, uid)
    m = serialize(mission)
    if not m["spec"]:
        raise HTTPException(status_code=409, detail="Compile the mission spec before planning the work graph.")
    messages = [
        {"role": "system", "content": ai_engine.SYSTEM["decompose"]},
        {"role": "user", "content": f"Mission spec:\n\n{m['spec'][:14000]}\n\nStack: {', '.join(m['stack']) or 'see spec'}\n"
                                    f"Autonomy: {m['autonomy']}\nReturn the JSON object only."},
    ]
    inputs = {"title": m["title"], "intent": m["intent"], "spec": m["spec"], "stack": m["stack"]}
    if data.stream:
        return sse_response(_plan_events(messages, inputs, m, uid, data.replace))
    return await _save_plan(await _complete_plan(messages, inputs), m, uid, data.replace)


async def _complete_plan(messages: list, inputs: dict) -> str:
    try:
        return await ai_engine.complete("decompose", messages, inputs)
    except ai_engine.AIError as err:
        raise HTTPException(status_code=502, detail=str(err))


async def _plan_events(messages: list, inputs: dict, m: dict, uid: str, replace: bool) -> AsyncIterator[str]:
    text, sent, error = "", 0, None
    async for line in ai_engine.stream("decompose", messages, inputs):
        event = ai_engine.parse_event(line.strip())
        if event.get("error"):
            error = event["error"]["message"]
            continue
        text += ((event.get("choices") or [{}])[0].get("delta") or {}).get("content") or ""
        if '"' in line:
            titles = ai_engine.titles_so_far(text)
            for title in titles[sent:]:
                yield "data: " + json.dumps({"planned": title}) + "\n\n"
            sent = len(titles)
    try:
        if text and (error or not ai_engine.parse_units(text)):
            # Cut off part-way. Nothing is saved yet, so ask again in one piece.
            logger.warning("Streamed plan was unusable (%s); retrying in one piece", error)
            yield "data: " + json.dumps({"restarted": True}) + "\n\n"
            text = await _complete_plan(messages, inputs)
        elif error:
            raise HTTPException(status_code=502, detail=error)
        plan = await _save_plan(text, m, uid, replace)
        yield "data: " + json.dumps({"plan": plan}) + "\n\n"
    except HTTPException as err:
        yield ai_engine.sse_error(err.detail)
    except Exception:  # noqa: BLE001 - the response has started, so report it in-band
        logger.exception("Saving the plan failed")
        yield ai_engine.sse_error("The plan could not be saved. Your previous plan is unchanged.")
    yield "data: [DONE]\n\n"


async def _save_plan(content: str, m: dict, uid: str, replace: bool) -> dict:
    mission_id = m["id"]
    raw_units = ai_engine.parse_units(content)
    if not raw_units:
        raise HTTPException(status_code=502, detail="The model did not return a usable work graph. Try again.")

    coerced = [_coerce_unit(r) for r in raw_units[:30]]
    graph.sanitize(coerced)
    graph.separate_collisions(coerced)
    now = now_iso()
    rows = []
    for c in coerced:
        meta = c["meta"]
        meta["agent"] = c["agent"]
        rows.append({
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "project_id": mission_id,
            "title": c["title"],
            "description": c["brief"],
            "status": "todo",
            "priority": c["risk"],
            "story_points": c["complexity"],
            "sprint": c["sprint"],
            "type": LANES[c["lane"]],
            "created_at": now,
            "meta": meta,
        })

    existing = await load_units(mission_id, uid)
    if replace:
        # New rows go in before the old ones come out: a failed insert must not
        # leave the mission with no plan at all.
        await db.units.insert_many(rows)
        if existing:
            await db.units.delete({"id": [u["id"] for u in existing], "user_id": uid})
        units = rows
    else:
        _renumber(rows, {unit_meta(u).get("key") for u in existing})
        await db.units.insert_many(rows)
        units = [*existing, *rows]
    await db.missions.update({"id": mission_id, "user_id": uid}, {"status": "planned"})
    await log_event(uid, "mission.planned", f"{m['title']}: {len(rows)} units")

    graph.annotate_states(units)
    return {
        "units": in_order(units),
        "critical_path": graph.critical_path(units),
        "collisions": graph.file_collisions(units),
    }


def _renumber(rows: List[dict], taken: set) -> None:
    """Give added units keys that do not clash with the ones already there."""
    n, renamed = 1, {}
    for row in rows:
        while f"U{n}" in taken:
            n += 1
        renamed[row["meta"]["key"]] = f"U{n}"
        taken.add(f"U{n}")
    for row in rows:
        meta = row["meta"]
        meta["key"] = renamed[meta["key"]]
        meta["depends_on"] = [renamed[d] for d in meta["depends_on"]]


@router.post("/review")
@limiter.limit("10/minute")
async def review(request: Request, data: ReviewIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    criteria = data.criteria.strip()
    unit = None
    unit_files: List[str] = []
    if data.unit_id:
        unit = await db.units.find_one({"id": data.unit_id, "user_id": uid})
        if not unit:
            raise HTTPException(status_code=404, detail="Unit not found")
        meta = unit_meta(unit)
        unit_files = meta.get("files") or []
        if not criteria:
            criteria = "\n".join(f"- {a}" for a in meta.get("acceptance", []))
        brief = f"Unit {meta.get('key', '')}: {unit.get('title', '')}\n\nBrief:\n{unit.get('description', '')[:3000]}\n\n"
    else:
        brief = ""
    messages = [
        {"role": "system", "content": ai_engine.SYSTEM["review"]},
        {"role": "user", "content": f"{brief}Acceptance criteria:\n{criteria or '(none supplied: judge correctness and safety only)'}\n\n"
                                    f"Diff / agent output:\n```\n{data.diff[:60000]}\n```"},
    ]

    async def save(text: str):
        lines = text.splitlines()
        verdict = policy.verdict_from_text(text) or "NEEDS CHANGES"
        summary = next((ln.strip()[:240] for ln in lines[1:] if ln.strip() and not ln.strip().startswith("#")), "")
        await log_event(uid, "review." + verdict.lower().replace(" ", "_"), unit.get("title", "Ad-hoc diff") if unit else "Ad-hoc diff")
        if not unit:
            return
        # Re-read the unit: the stream can take a while and the operator may
        # have moved it on the board in the meantime.
        current = await db.units.find_one({"id": unit["id"], "user_id": uid}) or unit
        meta = dict(unit_meta(current))
        mission, siblings = await load_mission(current["project_id"], uid) if current.get("project_id") else ({}, [])
        autonomy = (mission.get("meta") or {}).get("autonomy", "supervised")
        on_path = meta.get("key") in graph.critical_path(siblings) if siblings else False
        old_status = current.get("status", "todo")
        outcome = policy.decide(autonomy, verdict, current.get("priority", "medium"), old_status, on_path)
        meta["review"] = {
            "verdict": verdict,
            "summary": summary,
            "at": now_iso(),
            "policy": {**outcome, "autonomy": autonomy, "from": old_status},
        }
        patch = {"meta": meta}
        if outcome["status"] != old_status:
            patch["status"] = outcome["status"]
            stamp_status(meta, old_status, outcome["status"])
        await db.units.update({"id": current["id"], "user_id": uid}, patch)
        if outcome["status"] != old_status:
            await log_event(uid, f"unit.{outcome['status']}", f"{meta.get('key', '')} {current.get('title', '')} · {outcome['reason']}")

    return sse_response(tee(ai_engine.stream("review", messages, {"diff": data.diff, "criteria": criteria, "unit_files": unit_files}), save))


@router.post("/ask")
@limiter.limit("20/minute")
async def ask_vault(request: Request, data: AskIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    docs = await user_docs(uid, data.mission_id)
    ranked = retrieval.rank(data.question, docs, 4)
    sources = [{"n": i, "id": d["id"], "title": d.get("title", ""), "score": s} for i, (s, d) in enumerate(ranked, 1)]
    context = "\n\n".join(f"[{i}] {d.get('title')}\n{d.get('content', '')[:3000]}" for i, (_, d) in enumerate(ranked, 1))
    messages = [
        {"role": "system", "content": ai_engine.SYSTEM["ask"]},
        {"role": "user", "content": f"Context documents:\n\n{context or '(no matching documents)'}\n\nQuestion: {data.question}"},
    ]
    await log_event(uid, "vault.asked", data.question)

    async def gen():
        yield "data: " + json.dumps({"sources": sources, "searched": len(docs)}) + "\n\n"
        async for line in ai_engine.stream("ask", messages, {"docs": [d for _, d in ranked], "question": data.question}):
            yield line

    return sse_response(gen())


@router.post("/context-file")
@limiter.limit("10/minute")
async def context_file(request: Request, data: ContextIn, current_user=Depends(get_current_user)):
    uid = current_user["id"]
    mission = serialize(await get_owned(data.mission_id, uid)) if data.mission_id else None
    docs = [d for d in await user_docs(uid, data.mission_id) if d.get("source_type") != "agents"]
    budget, parts = 24000, []
    for d in docs:
        chunk = f"[{d.get('source_type', 'text')}] {d.get('title')}\n{d.get('content', '')[:6000]}"
        if budget - len(chunk) < 0:
            break
        budget -= len(chunk)
        parts.append(chunk)
    spec = f"\n\nMission spec:\n{mission['spec'][:6000]}" if mission and mission.get("spec") else ""
    messages = [
        {"role": "system", "content": ai_engine.SYSTEM["context"]},
        {"role": "user", "content": "Vault documents:\n\n" + ("\n\n---\n\n".join(parts) or "(empty vault)") + spec},
    ]
    await log_event(uid, "vault.compiled", mission["title"] if mission else "Workspace AGENTS.md")
    return sse_response(ai_engine.stream("context", messages, {"docs": docs, "mission": mission}))
