"""Model access: OpenRouter with model fallback, or a deterministic mock.

The mock provider exists so the full product (and the test suite) runs with
no API key. It is not a toy: the review mock is a real heuristic diff linter
and the vault mock returns cited excerpts. It is disabled in production by
config.py.
"""
import asyncio
import json
import logging
import re
from typing import AsyncIterator, List, Optional

import httpx

from backend import config, prompts

logger = logging.getLogger(__name__)

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
UNAVAILABLE = "The AI service is temporarily unavailable. Please try again."


class AIError(Exception):
    pass


def _headers():
    return {
        "Authorization": f"Bearer {config.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "X-Title": "Archon",
    }


def _models() -> List[str]:
    return [config.DEFAULT_MODEL] + [m for m in config.FALLBACK_MODELS if m != config.DEFAULT_MODEL]


def _sse(content: str) -> str:
    return "data: " + json.dumps({"choices": [{"delta": {"content": content}}]}) + "\n\n"


def _sse_error(message: str) -> str:
    return "data: " + json.dumps({"error": {"message": message}}) + "\n\n"


async def stream(kind: str, messages: list, mock_input: Optional[dict] = None) -> AsyncIterator[str]:
    """Yields SSE lines in OpenAI delta format, ending with [DONE]."""
    if config.AI_PROVIDER == "mock":
        text = MOCK[kind](mock_input or {})
        for chunk in re.findall(r"\S+\s*|\s+", text):
            yield _sse(chunk)
            await asyncio.sleep(0.004)
        yield "data: [DONE]\n\n"
        return

    for model in _models():
        try:
            async with httpx.AsyncClient(timeout=120) as client:
                async with client.stream(
                    "POST", OPENROUTER_URL, headers=_headers(),
                    json={"model": model, "messages": messages, "stream": True, "max_tokens": 4096},
                ) as resp:
                    if resp.status_code != 200:
                        body = await resp.aread()
                        logger.warning("Model %s failed (%s): %s", model, resp.status_code, body[:300])
                        continue
                    async for line in resp.aiter_lines():
                        if line.startswith("data: "):
                            yield line + "\n\n"
                    return
        except Exception as err:  # noqa: BLE001
            logger.error("Streaming error from %s: %s", model, err)
    yield _sse_error(UNAVAILABLE)
    yield "data: [DONE]\n\n"


async def complete(kind: str, messages: list, mock_input: Optional[dict] = None) -> str:
    if config.AI_PROVIDER == "mock":
        return MOCK[kind](mock_input or {})
    last_status = None
    for model in _models():
        try:
            async with httpx.AsyncClient(timeout=120) as client:
                resp = await client.post(
                    OPENROUTER_URL, headers=_headers(),
                    json={"model": model, "messages": messages, "stream": False, "max_tokens": 6000},
                )
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"]
            last_status = resp.status_code
            logger.warning("Model %s failed (%s): %s", model, resp.status_code, resp.text[:300])
        except Exception as err:  # noqa: BLE001
            logger.error("Completion error from %s: %s", model, err)
    raise AIError(f"{UNAVAILABLE} (upstream status {last_status})")


def parse_units(content: str) -> list:
    """Extracts the unit list from a model response (object or bare array,
    with or without code fences)."""
    text = content.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]+?)```", text)
    if fence:
        text = fence.group(1).strip()
    for candidate in (text, _slice(text, "{", "}"), _slice(text, "[", "]")):
        if not candidate:
            continue
        try:
            data = json.loads(candidate)
        except (ValueError, TypeError):
            continue
        if isinstance(data, dict):
            data = data.get("units") or data.get("tasks") or []
        if isinstance(data, list):
            return [u for u in data if isinstance(u, dict)]
    return []


def _slice(text: str, open_ch: str, close_ch: str) -> Optional[str]:
    start, end = text.find(open_ch), text.rfind(close_ch)
    return text[start: end + 1] if start != -1 and end > start else None


# ---------------------------------------------------------------- mock provider

_CLAUSE_BREAK = re.compile(r"[.,;:\n(]| from | with | so that | filtered | using | via ", re.I)
_LEAD_IN = re.compile(
    r"^(?:please\s+)?(?:(?:let|allow|enable|help)\s+(?:our\s+|the\s+)?\w+\s+(?:to\s+)?"
    r"|(?:we|i)\s+(?:need|want)\s+to\s+)",
    re.I,
)
_POSSESSIVE = re.compile(r"\b(?:their|our|my|your|his|her)\s+", re.I)


def _title_from(intent: str) -> str:
    """Short sentence-case title: first clause, minus lead-ins like 'Let customers'."""
    clause = _CLAUSE_BREAK.split(intent.strip(), maxsplit=1)[0]
    clause = _POSSESSIVE.sub("", _LEAD_IN.sub("", clause.strip()))
    words = clause.split()[:6]
    if not words:
        return "New mission"
    title = " ".join(words)
    return title[0].upper() + title[1:]


def _mock_spec(inp: dict) -> str:
    intent = inp.get("intent", "").strip() or "an internal tool"
    stack = ", ".join(inp.get("stack") or []) or "TypeScript, React, FastAPI, PostgreSQL"
    title = inp.get("title") or _title_from(intent)
    return f"""# {title}
A working first release of: {intent[:180]}

## Objective
Ship the smallest version of {title} that a real user can complete end to end, built on {stack}. The release must be observable, tested, and deployable from the main branch.

## Non-goals
- Multi-tenant billing and plan management.
- Native mobile apps; the web client must be responsive instead.
- Admin analytics beyond basic request logging.

## Users & scenarios
- A first-time user signs up and completes the core flow in under two minutes so that value is obvious on day one.
- A returning user finds previous work from the dashboard so that nothing has to be redone.
- An operator reads structured logs so that failures can be traced to a request.

## Constraints
- Stack: {stack}.
- Every endpoint validates input and returns typed errors.
- p95 API latency under 300 ms for reads on a seeded dataset.
- Autonomy: {inp.get("autonomy", "supervised")}; agents open PRs, humans merge.

## Architecture sketch
- Web client renders the core flow and talks to a JSON API.
- API service owns validation, auth checks and persistence.
- PostgreSQL stores users and domain records; migrations are versioned.
- Background worker handles slow jobs so requests stay fast.
- CI runs lint, typecheck and tests on every PR.

## Acceptance criteria
- [ ] `npm test` and `pytest` pass on a clean checkout.
- [ ] Creating, listing, updating and deleting the core record works through the API.
- [ ] Unauthenticated requests to protected endpoints return 401.
- [ ] The core flow works at 375 px viewport width.
- [ ] Database migrations apply from zero and are reversible.
- [ ] Errors are logged as JSON with a request id.

## Risks & open questions
- Which auth provider is already approved for use? (human)
- Data retention period for user records is undefined. (human)
- Background job volume is unknown; the queue choice may change.
"""


def _mock_units(inp: dict) -> str:
    stack_l = " ".join(inp.get("stack") or []).lower()
    is_py = any(k in stack_l for k in ("python", "fastapi"))
    is_go = "go" in stack_l.split() or "rust" in stack_l
    api_test = "pytest tests/records -q" if is_py else ("go test ./..." if is_go else "npm test -- records")
    auth_test = "pytest tests/auth -q" if is_py else ("go test ./internal/auth/..." if is_go else "npm test -- auth")
    log_test = "pytest tests/logging -q" if is_py else ("go test ./internal/telemetry/..." if is_go else "npm test -- logging")
    ext = "py" if is_py else ("go" if is_go else "ts")

    plan = [
        ("U1", "Define data model and migrations", "infra", [], 3, "medium", "claude-code",
         ["db/migrations/**", f"src/models/*.{ext}"], ["Migration creates all core tables", "Down migration reverts cleanly"],
         ["npm run db:migrate && npm run db:rollback"]),
        ("U2", "Write API contract and shared types", "build", [], 2, "low", "codex",
         ["api/openapi.yaml", "src/types/**"], ["OpenAPI spec validates", "Types generated from spec"],
         ["npx @redocly/cli lint api/openapi.yaml"]),
        ("U3", "Implement auth middleware and session checks", "build", ["U2"], 3, "high", "claude-code",
         [f"src/middleware/auth.{ext}", "tests/auth/**"], ["Protected routes return 401 without a token"],
         [auth_test]),
        ("U4", "Build core record CRUD endpoints", "build", ["U1", "U2"], 5, "medium", "claude-code",
         [f"src/routes/records.{ext}", "tests/records/**"], ["CRUD round-trip passes", "Invalid input returns 422"],
         [api_test]),
        ("U5", "Build core flow UI screens", "build", ["U2"], 5, "medium", "cursor",
         ["web/src/pages/**", "web/src/components/**"], ["Flow completes at 375px and 1440px"],
         ["npm run test -- core-flow"]),
        ("U6", "Wire UI to API with error states", "build", ["U4", "U5"], 3, "medium", "cursor",
         ["web/src/lib/api.*", "web/src/pages/index.*"], ["Loading, empty and error states render"],
         ["npm run test:e2e -- core"]),
        ("U7", "Add structured logging and request ids", "infra", ["U3"], 2, "low", "codex",
         [f"src/logging.{ext}", f"src/middleware/request_id.{ext}"], ["Every log line is JSON with request_id"],
         [log_test]),
        ("U8", "Choose auth provider and retention policy", "spike", [], 1, "high", "human",
         ["docs/decisions/**"], ["ADR merged with the chosen provider and retention period"],
         ["test -f docs/decisions/0001-auth.md"]),
        ("U9", "Set up CI pipeline and preview deploys", "infra", ["U1"], 3, "medium", "codex",
         [".github/workflows/**"], ["CI runs lint, typecheck and tests on PRs"],
         ["act -j test"]),
    ]
    units = []
    for key, title, lane, deps, cx, risk, agent, files, acceptance, verify in plan:
        units.append({
            "key": key, "title": title, "lane": lane, "depends_on": deps, "complexity": cx,
            "risk": risk, "agent": agent, "files": files, "acceptance": acceptance, "verify": verify,
            "est_tokens": cx * 22000 + 18000,
            "brief": (
                f"**Goal:** {title} for *{inp.get('title', 'this mission')}*.\n\n"
                "**Steps:**\n1. Read AGENTS.md and the mission spec.\n"
                f"2. Limit changes to: {', '.join(files)}.\n"
                "3. Implement the smallest change that satisfies the acceptance checks.\n"
                "4. Run the verify commands and paste their output into the PR description.\n\n"
                "**Do not:** change public interfaces owned by other units or add dependencies without noting them."
            ),
        })
    return json.dumps({"units": units})


_RISKY = [
    (r"\w*(api[_-]?key|_key|secret|password|token)\w*\s*[:=]\s*['\"][^'\"]{8,}|\b(sk_live_|sk-or-v1-|ghp_|xox[bp]-|AKIA[0-9A-Z]{12})", "critical", "Hard-coded credential", "Load it from the environment and rotate the exposed value."),
    (r"\beval\(|exec\(", "high", "Dynamic code execution", "Remove eval/exec or strictly whitelist the input."),
    (r"(SELECT|INSERT|UPDATE|DELETE)[^\n]*(\+\s*\w|\$\{|%s'|f\")", "high", "Possible SQL built from strings", "Use parameterised queries."),
    (r"dangerouslySetInnerHTML|innerHTML\s*=", "high", "Raw HTML injection point", "Sanitise the HTML or render text."),
    (r"console\.log\(|print\(", "low", "Debug output left in", "Remove it or use the structured logger."),
    (r"TODO|FIXME|XXX", "medium", "Unfinished marker", "Resolve it or open a follow-up unit."),
    (r"except\s*:\s*pass|catch\s*\(\w*\)\s*\{\s*\}", "medium", "Swallowed error", "Log and re-raise, or handle explicitly."),
    (r"verify\s*=\s*False|rejectUnauthorized:\s*false", "high", "TLS verification disabled", "Keep certificate verification on."),
]


def _in_unit_scope(path: str, allowed_patterns: List[str]) -> bool:
    if not allowed_patterns:
        return True
    norm = path.strip().lstrip("./")
    for pat in allowed_patterns:
        prefix = pat.strip().lstrip("./").split("*")[0].rstrip("/")
        if not prefix or norm == prefix or norm.startswith(prefix + "/") or norm.startswith(prefix):
            return True
    return False


def _mock_review(inp: dict) -> str:
    diff = inp.get("diff", "")
    criteria = [c.strip(" -*[]x\t") for c in inp.get("criteria", "").splitlines() if c.strip(" -*[]x\t")]
    unit_files = inp.get("unit_files") or []
    added = [l[1:] for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++")]
    is_raw_snippet = False
    if not added and diff.strip():
        # Support pasting raw code output directly (not only unified git diff format)
        raw_lines = [l for l in diff.splitlines() if l.strip()]
        if raw_lines:
            added = raw_lines
            is_raw_snippet = True
    files = re.findall(r"^\+\+\+ b/(.+)$", diff, flags=re.M)
    touches_tests = any(re.search(r"(test|spec)", f, re.I) for f in files) or any(
        re.search(r"\bdef test_|\bit\(|\bdescribe\(|\bexpect\(", l) for l in added
    )
    findings = []
    for pattern, sev, label, fix in _RISKY:
        for line in added:
            if re.search(pattern, line, flags=re.I):
                findings.append((sev, label, line.strip()[:80], fix))
                break
    if unit_files and files:
        out_of_scope = [f for f in files if not _in_unit_scope(f, unit_files)]
        if out_of_scope:
            findings.append((
                "medium",
                "Out-of-scope file modified",
                ", ".join(out_of_scope[:3]),
                f"Restrict edits to unit scope: {', '.join(unit_files[:3])}.",
            ))
    if added and not touches_tests:
        findings.append(("medium", "No tests changed", f"{len(added)} added lines, 0 test files", "Add tests covering the new behaviour."))
    severities = {f[0] for f in findings}
    if not added:
        verdict, why = "FAIL", "No code or diff lines were found; paste a unified diff or code change to review."
    elif "critical" in severities or "high" in severities:
        verdict, why = "FAIL" if "critical" in severities else "NEEDS CHANGES", "High-severity issues block merge."
    elif findings:
        verdict, why = "NEEDS CHANGES", "The change is close but has open findings."
    else:
        verdict, why = "PASS", "All offline safety and criteria checks passed."
    crit_lines = []
    text = "\n".join(added).lower()
    for c in criteria or ["(no acceptance criteria supplied)"]:
        words = [w for w in re.findall(r"[a-z]{5,}", c.lower())][:4]
        hit = words and sum(w in text for w in words) >= max(1, len(words) // 2)
        crit_lines.append(f"- {'✅' if hit else '⚠️'} {c} — {'related code found in the diff' if hit else 'no direct evidence in the diff'}")
    find_lines = [f"{i}. **[{s}]** `{snip}` — {label}. Fix: {fix}" for i, (s, label, snip, fix) in enumerate(findings, 1)] or ["None."]
    source_desc = f"code snippet ({len(added)} line(s))" if is_raw_snippet else f"{len(files) or 'unknown'} file(s), {len(added)} added line(s)"
    return (
        f"VERDICT: {verdict}\n{why}\n\n## Criteria\n" + "\n".join(crit_lines)
        + "\n\n## Findings\n" + "\n".join(find_lines)
        + "\n\n## Tests to add\n- Cover each acceptance criterion with one automated test.\n- Add a failure-path test for invalid or unauthenticated input.\n\n"
        f"## Merge note\nLocal audit of {source_desc}: {verdict}. "
        "Connect an OpenRouter API key when ready for deeper semantic model review."
    )


def _mock_ask(inp: dict) -> str:
    docs = inp.get("docs") or []
    if not docs:
        return "No matching documents were found in your Context Vault. Add architecture notes, API rules, or runbooks and ask again."
    lines = [f"Found {len(docs)} matching document(s) in your Context Vault:\n"]
    for i, d in enumerate(docs, 1):
        excerpt = " ".join(d.get("content", "").split()[:45])
        lines.append(f"- **{d.get('title')}**: {excerpt}… [{i}]")
    lines.append("\n_Running in local retrieval mode. Add an OpenRouter API key later for synthesized answers._")
    return "\n".join(lines)


def _mock_context(inp: dict) -> str:
    docs = inp.get("docs") or []
    mission = inp.get("mission") or {}
    overview = mission.get("description") or mission.get("intent") or "Repository instructions compiled from the Archon Context Vault."
    stack = ", ".join(mission.get("stack") or [])
    refs = "\n".join(f"- **{d.get('title')}** (`{d.get('source_type', 'text')}`)" for d in docs) or "- Add ADRs, API rules, or runbooks in Context Vault."
    extracted_rules = []
    for d in docs[:6]:
        for line in (d.get("content") or "").splitlines():
            stripped = line.strip()
            if stripped.startswith(("- ", "* ")) and len(stripped) > 8:
                extracted_rules.append(stripped)
            if len(extracted_rules) >= 8:
                break
    rules_block = "\n".join(extracted_rules) or "- Keep every change scoped to the files listed in its work unit.\n- Return structured JSON errors on all endpoints."
    setup_cmd = "npm install && pip install -r backend/requirements.txt" if "FastAPI" in stack or "Python" in stack else "npm install"
    test_cmd = "pytest && npm run build" if "FastAPI" in stack or "Python" in stack else "npm test && npm run build"
    return f"""# AGENTS.md

## Project overview
{overview}{f" Stack: {stack}." if stack else ""}

## Setup
```bash
{setup_cmd}
```

## Build, test and lint
```bash
{test_cmd}
```

## Architecture map
Compiled from {len(docs)} Context Vault document(s):
{refs}

## Conventions
{rules_block}

## Guardrails
- Never commit secrets, API keys, or `.env` files.
- Never edit an already-applied database migration; create a new migration file instead.
- Do not modify files outside the assigned unit's file scope.

## Definition of done
- Every verify command listed on the work unit passes cleanly.
- The Archon Review Gate returns `PASS` with zero high or critical findings.
"""


def _mock_refine(inp: dict) -> str:
    intent = " ".join(inp.get("intent", "").split())
    return (
        f"Build {intent[:160]}. Primary user: the team member who does this work today by hand. "
        "Capabilities that matter: create and edit the core record, see status at a glance, share a link with a teammate, "
        "and export results. Constraints: web first, works on a laptop and a phone, sign-in required. "
        "Out of scope: billing, native apps, and admin analytics."
    )


MOCK = {
    "spec": _mock_spec,
    "decompose": _mock_units,
    "review": _mock_review,
    "ask": _mock_ask,
    "context": _mock_context,
    "refine": _mock_refine,
}

SYSTEM = {
    "spec": prompts.SPEC,
    "decompose": prompts.DECOMPOSE,
    "review": prompts.REVIEW,
    "ask": prompts.ASK,
    "context": prompts.CONTEXT_FILE,
    "refine": prompts.REFINE,
}
