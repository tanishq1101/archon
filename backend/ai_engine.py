"""Model access: Gemini first, OpenRouter as fallback, or a deterministic mock.

Both providers speak the OpenAI chat-completions protocol, so one request path
serves them and the client has a single SSE parser.

The mock provider exists so the full product (and the test suite) runs with
no API key. It is domain-aware, stack-aware, and grounded in Context Vault
documents: specs cite matched ADRs, work graphs decompose into realistic
domain-scoped files and verify commands, and the review mock performs
line-level security, scope, and criterion verification. It is disabled in
production by config.py.
"""
import asyncio
import contextlib
import json
import logging
import re
import time
from typing import AsyncIterator, Iterator, List, NamedTuple, Optional

import httpx

from backend import config, prompts

logger = logging.getLogger(__name__)

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai"
GEMINI_URL = f"{GEMINI_BASE}/chat/completions"

# Seconds. The browser waits 270 for a work graph (MissionDetail.jsx), so one hung
# model must not use it all up before the next one gets a turn.
ATTEMPT_TIMEOUT = 75
COMPLETE_BUDGET = 240
# Streams show their first text within a few seconds. A model that stays silent
# this long is stuck, so the next one gets a turn; the same goes for a stall.
FIRST_TOKEN_TIMEOUT = 25
STALL_TIMEOUT = 40

UNAVAILABLE = "The AI service is temporarily unavailable. Please try again."
KEY_REJECTED = "The AI provider rejected the server's API key. Check the key in the project settings."
NO_CREDITS = "The AI provider account is out of credits."
RATE_LIMITED = "The AI rate limit was reached. Wait a minute and try again."
INTERRUPTED = "The response was cut off before it finished. Please try again."


class AIError(Exception):
    pass


class _Target(NamedTuple):
    provider: str
    url: str
    key: str
    model: str


def _targets() -> List[_Target]:
    """Every (provider, model) worth trying, best first."""
    targets = []
    if config.GEMINI_API_KEY:
        targets += [_Target("gemini", GEMINI_URL, config.GEMINI_API_KEY, m)
                    for m in dict.fromkeys(config.GEMINI_MODELS)]
    if config.OPENROUTER_API_KEY:
        targets += [_Target("openrouter", OPENROUTER_URL, config.OPENROUTER_API_KEY, m)
                    for m in dict.fromkeys([config.DEFAULT_MODEL] + config.FALLBACK_MODELS)]
    return targets


def primary_model() -> str:
    if config.AI_PROVIDER == "mock":
        return "local-deterministic"
    return config.GEMINI_MODELS[0] if config.AI_PROVIDER == "gemini" else config.DEFAULT_MODEL


def _headers(key: str) -> dict:
    return {"Authorization": f"Bearer {key}", "Content-Type": "application/json", "X-Title": "Meridian"}


def _payloads(target: _Target, kind: str, messages: list, stream_reply: bool) -> Iterator[dict]:
    """The request to send, then a plainer one to try if the first is refused."""
    base = {"model": target.model, "messages": messages, "stream": stream_reply}
    if target.provider == "openrouter":
        yield {**base, "max_tokens": 6000 if kind == "decompose" else 4096}
        return
    # Gemini counts its thinking against max_tokens, so it needs more room.
    base["max_tokens"] = 16384 if kind == "decompose" else 8192
    extra = {"reasoning_effort": "low"}
    if kind == "decompose":
        extra["response_format"] = {"type": "json_object"}
    yield {**base, **extra}
    yield base


def _reason(status: int, body: str) -> str:
    text = body.lower()
    # Gemini answers a bad key with 400, not 401.
    if status in (401, 403) or (status == 400 and ("api key" in text or "auth key" in text)):
        return KEY_REJECTED
    if status == 402:
        return NO_CREDITS
    if status == 429:
        return RATE_LIMITED
    return UNAVAILABLE


class _Attempts:
    """Remembers why calls failed. The first specific reason wins, so a problem
    with the primary provider is not hidden by one from the fallback."""

    def __init__(self):
        self.reason = UNAVAILABLE
        self.status = None
        self.rejected = set()

    def failed(self, target: _Target, status: int, body: str) -> bool:
        """Records a refusal. True when the plainer payload is worth a try."""
        reason = _reason(status, body)
        logger.warning("%s model %s failed (%s): %s", target.provider, target.model, status, body[:300])
        if self.reason == UNAVAILABLE:
            self.reason, self.status = reason, status
        if reason == KEY_REJECTED:
            self.rejected.add(target.provider)
        return status == 400 and reason != KEY_REJECTED


def _sse(content: str) -> str:
    return "data: " + json.dumps({"choices": [{"delta": {"content": content}}]}) + "\n\n"


def sse_error(message: str) -> str:
    return "data: " + json.dumps({"error": {"message": message}}) + "\n\n"


def parse_event(line: str) -> dict:
    if not line.startswith("data: ") or line.startswith("data: [DONE]"):
        return {}
    try:
        data = json.loads(line[6:])
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def _has_text(event: dict) -> bool:
    choices = event.get("choices") or [{}]
    return bool((choices[0].get("delta") or {}).get("content"))


async def stream(kind: str, messages: list, mock_input: Optional[dict] = None) -> AsyncIterator[str]:
    """Yields SSE lines in OpenAI delta format, ending with [DONE]."""
    if config.AI_PROVIDER == "mock":
        text = MOCK[kind](mock_input or {})
        chunks = re.findall(r"\S+\s*|\s+", text)
        # A plan is long JSON; send it in bigger pieces so the demo stays quick.
        size = max(1, len(chunks) // 400)
        for i in range(0, len(chunks), size):
            yield _sse("".join(chunks[i:i + size]))
            await asyncio.sleep(0.003)
        yield "data: [DONE]\n\n"
        return

    attempts = _Attempts()
    for target in _targets():
        if target.provider in attempts.rejected:
            continue
        for payload in _payloads(target, kind, messages, True):
            started = False
            first_by = time.monotonic() + FIRST_TOKEN_TIMEOUT
            try:
                async with httpx.AsyncClient(timeout=STALL_TIMEOUT) as client:
                    request = client.build_request("POST", target.url, headers=_headers(target.key), json=payload)
                    resp = await asyncio.wait_for(client.send(request, stream=True), FIRST_TOKEN_TIMEOUT)
                    async with contextlib.aclosing(resp):
                        if resp.status_code != 200:
                            body = (await resp.aread()).decode(errors="replace")
                            if attempts.failed(target, resp.status_code, body):
                                continue
                            break
                        lines = resp.aiter_lines()
                        while True:
                            limit = STALL_TIMEOUT if started else max(0, first_by - time.monotonic())
                            line = await asyncio.wait_for(anext(lines, None), limit)
                            if line is None:
                                break
                            event = parse_event(line)
                            if _has_text(event):
                                started = True
                                yield line + "\n\n"
                            elif event.get("error"):
                                raise AIError(str(event["error"]))
            except Exception as err:  # noqa: BLE001
                logger.error("Streaming error from %s: %r", target.model, err)
                if started:
                    # Text is already on screen; another model would append a second answer.
                    yield sse_error(INTERRUPTED)
                    yield "data: [DONE]\n\n"
                    return
                break
            if started:
                yield "data: [DONE]\n\n"
                return
            logger.warning("%s returned an empty reply", target.model)
            break
    yield sse_error(attempts.reason)
    yield "data: [DONE]\n\n"


async def complete(kind: str, messages: list, mock_input: Optional[dict] = None) -> str:
    if config.AI_PROVIDER == "mock":
        return MOCK[kind](mock_input or {})
    attempts = _Attempts()
    deadline = time.monotonic() + COMPLETE_BUDGET
    for target in _targets():
        if target.provider in attempts.rejected:
            continue
        for payload in _payloads(target, kind, messages, False):
            limit = min(ATTEMPT_TIMEOUT, deadline - time.monotonic())
            if limit <= 0:
                break
            try:
                async with httpx.AsyncClient(timeout=limit) as client:
                    request = client.post(target.url, headers=_headers(target.key), json=payload)
                    # httpx times each read separately; this limits the whole attempt.
                    resp = await asyncio.wait_for(request, limit)
                if resp.status_code != 200:
                    if attempts.failed(target, resp.status_code, resp.text):
                        continue
                    break
                content = resp.json()["choices"][0]["message"].get("content")
                if content:
                    return content
                logger.warning("%s returned an empty reply", target.model)
            except Exception as err:  # noqa: BLE001
                logger.error("Completion error from %s: %r", target.model, err)
            break
    status = f" (upstream status {attempts.status})" if attempts.status else ""
    raise AIError(attempts.reason + status)


_probe = {"at": 0.0, "status": ""}


async def provider_status() -> str:
    """Whether the primary provider accepts its key. Costs no tokens."""
    if config.AI_PROVIDER == "mock":
        return "ok"
    now = time.monotonic()
    if _probe["status"] and now - _probe["at"] < 600:
        return _probe["status"]
    if config.AI_PROVIDER == "gemini":
        url, key = f"{GEMINI_BASE}/models", config.GEMINI_API_KEY
    else:
        url, key = "https://openrouter.ai/api/v1/key", config.OPENROUTER_API_KEY
    try:
        async with httpx.AsyncClient(timeout=6) as client:
            resp = await client.get(url, headers=_headers(key))
        if resp.status_code == 200:
            status = "ok"
        else:
            status = "key_rejected" if _reason(resp.status_code, resp.text) == KEY_REJECTED else "error"
    except Exception as err:  # noqa: BLE001
        logger.warning("Provider check failed: %s", err)
        status = "unreachable"
    _probe.update(at=now, status=status)
    return status


_UNIT_TITLE = re.compile(r'"title"\s*:\s*("(?:[^"\\]|\\.)+")')


def titles_so_far(partial: str) -> List[str]:
    """Unit titles already written in a plan that is still streaming."""
    titles = []
    for quoted in _UNIT_TITLE.findall(partial):
        try:
            titles.append(json.loads(quoted, strict=False))
        except ValueError:  # an escape JSON does not allow
            titles.append(quoted.strip('"'))
    return titles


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
    r"|(?:we|i)\s+(?:need|want)\s+to\s+|(?:build|create|architect|design|implement|add)\s+(?:an?\s+)?)",
    re.I,
)
_POSSESSIVE = re.compile(r"\b(?:their|our|my|your|his|her)\s+", re.I)
_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "into", "without", "existing",
    "build", "create", "add", "allow", "users", "customers", "system", "service", "app",
    "tool", "platform", "using", "across", "every", "should", "must",
}


def _title_from(intent: str) -> str:
    """Short sentence-case title: first clause, minus lead-ins."""
    clause = _CLAUSE_BREAK.split(intent.strip(), maxsplit=1)[0]
    clause = _POSSESSIVE.sub("", _LEAD_IN.sub("", clause.strip()))
    words = clause.split()[:7]
    if not words:
        return "New Mission"
    title = " ".join(words)
    return title[0].upper() + title[1:]


def _detect_domain(text: str) -> dict:
    """Classify the engineering domain from intent/title/spec so mock specs,
    refinements, and work graphs are genuinely accurate to the user's request."""
    low = text.lower()
    if any(k in low for k in ("billing", "invoice", "ledger", "stripe", "payment", "csv", "pdf", "pricing")):
        return {
            "kind": "billing",
            "module": "billing",
            "ui_name": "BillingExport",
            "non_goals": [
                "Direct credit-card acquiring or custom payment processor gateways.",
                "Multi-currency FX hedging beyond settled ledger snapshots.",
                "Native iOS/Android clients; the web billing console remains responsive down to 375 px.",
            ],
            "scenarios": [
                "Finance operators filter invoices by ISO date range and download signed CSV or PDF exports in under 2 seconds.",
                "Upstream services post ledger mutations with an `Idempotency-Key` header so network retries never double-charge.",
                "Security auditors verify every database query enforces `tenant_id` scoping and emits structured `request_id` logs.",
            ],
            "criteria": [
                "All monetary calculations use integer cents with zero floating-point rounding drift.",
                "Export endpoints honor `date_from` and `date_to` ISO-8601 bounds and escape CSV formula characters (`=`, `+`, `-`, `@`).",
                "Unauthenticated requests return HTTP 401 and cross-tenant requests return HTTP 403.",
                "Duplicate `Idempotency-Key` submissions replay the original receipt without duplicating rows.",
                "Database migrations apply cleanly from zero and include a verified down-migration.",
                "Automated unit and integration tests (`pytest` / `npm test`) pass on a clean checkout.",
            ],
        }
    if any(k in low for k in ("saml", "sso", "scim", "auth", "oauth", "login", "okta", "session", "jwt", "rbac")):
        return {
            "kind": "auth",
            "module": "sso",
            "ui_name": "SsoDirectory",
            "non_goals": [
                "Custom identity provider hosting; integrate standard SAML 2.0 / OIDC identity providers (Okta, Entra ID, Google).",
                "Deprecated password-only legacy flows without MFA or session rotation.",
                "Retroactive migration of deleted audit logs older than the configured retention window.",
            ],
            "scenarios": [
                "Enterprise IT admins configure SAML 2.0 metadata and SCIM provisioning tokens without breaking existing email sign-in.",
                "Employees authenticate via SSO with strict XML/JWT signature verification and replay protection.",
                "Deprovisioned SCIM users have active sessions revoked within 60 seconds with an immutable audit event.",
            ],
            "criteria": [
                "SAML assertions and JWT tokens validate cryptographic signatures, audience, issuer, and clock-skew bounds.",
                "Existing passwordless / email login continues working with zero session disruption.",
                "SCIM directory sync provisions and deprovisions tenant members idempotently.",
                "Unauthenticated or expired tokens return HTTP 401 with `{error, message, request_id}`.",
                "All auth state transitions emit structured audit events without logging raw tokens or secrets.",
                "End-to-end auth and regression test suites pass cleanly in CI.",
            ],
        }
    if any(k in low for k in ("migrate", "migration", "fastify", "express", "refactor", "legacy", "parity", "zero downtime")):
        return {
            "kind": "migration",
            "module": "gateway",
            "ui_name": "ParityMonitor",
            "non_goals": [
                "Changing public REST URL paths, status codes, or JSON response contracts during cutover.",
                "Database schema rewrites unrelated to transport-layer parity.",
                "Big-bang traffic switches without canary routing and instant rollback.",
            ],
            "scenarios": [
                "Existing API consumers continue calling public endpoints with zero breaking payload or header changes.",
                "Shadow-traffic parity runners compare legacy and migrated route responses for status, schema, and p95 latency.",
                "On-call engineers can shift traffic 5% -> 50% -> 100% or trigger a one-command rollback in under 30 seconds.",
            ],
            "criteria": [
                "100% of migrated routes match legacy HTTP status codes, headers, and JSON response envelopes on contract tests.",
                "p95 read latency stays at or below the legacy baseline (< 150 ms on seeded fixtures).",
                "Request validation rejects malformed payloads with deterministic HTTP 422 errors.",
                "Feature-flagged router supports instant rollback without dropping in-flight requests.",
                "Structured JSON logs preserve `request_id` correlation across legacy and target handlers.",
                "Full contract parity and load smoke tests pass in CI.",
            ],
        }
    if any(k in low for k in ("incident", "pagerduty", "slack", "on-call", "webhook", "event", "stream", "dead-letter", "replay")):
        return {
            "kind": "events",
            "module": "incidents",
            "ui_name": "IncidentTimeline",
            "non_goals": [
                "Replacing upstream paging schedules or SMS carrier delivery.",
                "Unbounded raw payload storage without TTL or PII scrubbing.",
                "Native mobile clients; the live operator console works responsively at 375 px and desktop.",
            ],
            "scenarios": [
                "Webhook ingestion deduplicates alerts and correlates recent git deploys within 500 ms.",
                "On-call engineers inspect a unified timeline of alerts, Slack threads, and owner handoff notes.",
                "Failed downstream deliveries route to an inspectable dead-letter queue with one-click idempotent replay.",
            ],
            "criteria": [
                "Webhook endpoints verify HMAC signatures and deduplicate replayed delivery IDs.",
                "Timeline API merges events in deterministic chronological order under p95 < 250 ms.",
                "Unauthenticated requests to operator endpoints return HTTP 401.",
                "Shift handoff summary compiles open incidents, owners, and mitigation links cleanly.",
                "Dead-letter replay is idempotent and records operator audit attribution.",
                "Automated unit, webhook signature, and UI flow tests pass cleanly.",
            ],
        }

    # Extract clean domain noun slug for custom engineering intents
    tokens = [w for w in re.findall(r"[a-z]{4,14}", low) if w not in _STOPWORDS]
    slug = tokens[0] if tokens else "workflow"
    cap = slug.capitalize()
    return {
        "kind": "custom",
        "module": slug,
        "ui_name": f"{cap}Workbench",
        "non_goals": [
            "Unrelated third-party integrations not required for the primary operator workflow.",
            "Native mobile binaries; the web interface must remain responsive down to 375 px.",
            "Speculative background pipelines outside the core verified release scope.",
        ],
        "scenarios": [
            f"An authenticated user completes the primary {slug} workflow end-to-end in under two minutes.",
            "Operators inspect live status, validation feedback, and clear recovery actions when an error occurs.",
            "Platform engineers trace every mutation via structured JSON logs keyed by `request_id`.",
        ],
        "criteria": [
            "Core create, read, update, and filter operations validate all inputs and pass integration tests.",
            "Unauthenticated requests to protected endpoints return HTTP 401 with a typed JSON error envelope.",
            "Every database query is parameterized and scoped to the authenticated workspace/tenant.",
            "The primary UI flow renders loading, empty, and error states cleanly at 375 px and 1440 px.",
            "Database migrations apply cleanly from zero and include a verified rollback step.",
            "All lint, typecheck, and automated unit tests pass on a clean checkout.",
        ],
    }


def _mock_spec(inp: dict) -> str:
    intent = inp.get("intent", "").strip() or "a production engineering feature"
    stack = ", ".join(inp.get("stack") or []) or "TypeScript, React, FastAPI, PostgreSQL"
    title = inp.get("title") or _title_from(intent)
    constraints = (inp.get("constraints") or "").strip()
    autonomy = inp.get("autonomy", "supervised")
    vault_docs = inp.get("vault_docs") or []
    dom = _detect_domain(f"{title} {intent} {constraints}")

    non_goals = "\n".join(f"- {item}" for item in dom["non_goals"])
    scenarios = "\n".join(f"- {item}" for item in dom["scenarios"])
    criteria = "\n".join(f"- [ ] {item}" for item in dom["criteria"])
    constraint_line = f"\n- Explicit mission constraints: {constraints}" if constraints else ""

    if vault_docs:
        vault_lines = "\n".join(
            f"- **[{i}] {d.get('title', 'Vault Record')}** (`{d.get('source_type', 'doc')}`): "
            + " ".join((d.get("content") or "").split()[:22]) + "…"
            for i, d in enumerate(vault_docs[:3], 1)
        )
        vault_section = f"\n## Context Vault grounding\n{vault_lines}\n"
    else:
        vault_section = ""

    return f"""# {title}
Scoped production specification for: {intent[:220]}

## Objective
Deliver a verified, production-ready implementation of **{title}** built on **{stack}**. Every work unit must enforce strict file-ownership boundaries, deterministic error envelopes, and automated verification before merge.

## Non-goals
{non_goals}

## Users & scenarios
{scenarios}

## Constraints & invariants
- Target stack: {stack}.
- Every endpoint validates inputs strictly and returns typed JSON errors (`{{error, message, request_id}}`).
- p95 API latency under 250 ms on seeded production-like fixtures.
- Governance mode: `{autonomy}` — agents execute scoped units; merges require Review Gate verification.{constraint_line}
{vault_section}
## Architecture & module boundaries
- **Data & schema layer:** Versioned, reversible migrations with strict tenant/workspace scoping (`db/migrations/**`).
- **Contract layer:** OpenAPI / shared TypeScript types agreed in Wave 1 before parallel route and UI work starts (`api/**`).
- **Service & route layer:** Idempotent domain logic and authenticated HTTP handlers (`src/services/{dom['module']}*`, `src/routes/{dom['module']}*`).
- **Client layer:** Responsive interface with explicit loading, empty, and error states (`web/src/pages/{dom['ui_name']}*`).
- **Verification layer:** Unit, contract, and security regression suites gated in CI (`tests/**`).

## Acceptance criteria
{criteria}

## Risks & mitigations
- **Parallel file collisions:** Mitigated by locking shared contracts in Wave 1 and assigning disjoint file globs in Wave 2.
- **Security & secret drift:** Mitigated by running every returned branch diff through the Meridian Review Gate prior to merge.
"""


def _mock_units(inp: dict) -> str:
    title_text = inp.get("title") or "Mission"
    intent_text = inp.get("intent") or ""
    spec_text = inp.get("spec") or ""
    stack_l = " ".join(inp.get("stack") or []).lower()
    dom = _detect_domain(f"{title_text} {intent_text} {spec_text[:600]}")
    mod = dom["module"]
    ui = dom["ui_name"]

    is_py = any(k in stack_l for k in ("python", "fastapi"))
    is_go = "go" in stack_l.split() or "rust" in stack_l
    ext = "py" if is_py else ("go" if is_go else "ts")

    svc_test = f"pytest tests/test_{mod}_service.py -q" if is_py else (f"go test ./internal/{mod}/..." if is_go else f"npm test -- {mod}.service")
    api_test = f"pytest tests/test_{mod}_routes.py -q" if is_py else (f"go test ./internal/http/..." if is_go else f"npm test -- {mod}.routes")
    auth_test = "pytest tests/test_auth_guard.py -q" if is_py else ("go test ./internal/auth/..." if is_go else "npm test -- auth.guard")
    obs_test = "pytest tests/test_telemetry.py -q" if is_py else ("go test ./internal/telemetry/..." if is_go else "npm test -- telemetry")
    mig_cmd = "alembic upgrade head && alembic downgrade -1" if is_py else "npm run db:migrate && npm run db:rollback"

    if dom["kind"] == "billing":
        u1_t, u2_t, u3_t = "Author ledger & invoice schema migrations", "Define OpenAPI billing & export contract", "Ratify tenant RLS & retention ADR"
        u4_t, u5_t, u6_t = "Implement idempotent cent-accurate service", "Build date-filtered CSV/PDF export endpoint", "Build responsive invoice filter & export drawer"
        u7_t, u8_t = "Wire export client, toast states & error handling", "Add audit logging & nightly balance reconciler"
    elif dom["kind"] == "auth":
        u1_t, u2_t, u3_t = "Author SSO connection & SCIM directory schema", "Define SAML 2.0 & SCIM OpenAPI contracts", "Ratify token rotation & session revocation ADR"
        u4_t, u5_t, u6_t = "Implement SAML assertion & signature verifier", "Build SCIM user/group sync endpoints", "Build admin SSO setup & domain verification UI"
        u7_t, u8_t = "Wire SSO login callback & session fallback flow", "Add immutable security audit log & rate limits"
    elif dom["kind"] == "migration":
        u1_t, u2_t, u3_t = "Snapshot legacy route fixtures & parity harness", "Compile shared request/response schema contracts", "Ratify canary traffic & 30s rollback ADR"
        u4_t, u5_t, u6_t = "Port core domain handlers to target runtime", "Implement auth & validation middleware parity", "Build shadow-traffic diff & latency monitor UI"
        u7_t, u8_t = "Wire canary router & instant rollback switch", "Add structured request_id correlation & CI gate"
    elif dom["kind"] == "events":
        u1_t, u2_t, u3_t = "Author event timeline & dead-letter schema", "Define webhook & timeline OpenAPI contract", "Ratify HMAC verification & retention ADR"
        u4_t, u5_t, u6_t = "Implement HMAC webhook ingest & deduplicator", "Build timeline correlation & replay endpoints", "Build live incident timeline & handoff drawer UI"
        u7_t, u8_t = "Wire real-time timeline polling & replay actions", "Add dead-letter backoff worker & structured logs"
    else:
        u1_t = f"Author {mod} data model & reversible migrations"
        u2_t = f"Define {mod} OpenAPI contract & shared types"
        u3_t = f"Document {mod} security & tenancy guardrails ADR"
        u4_t = f"Implement core {mod} domain service & validation"
        u5_t = f"Build authenticated {mod} REST endpoints"
        u6_t = f"Build responsive {ui} screens & states"
        u7_t = f"Wire {ui} client to API with error recovery"
        u8_t = f"Add structured request_id logging & CI suite"

    plan = [
        ("U1", u1_t, "infra", [], 3, "high", "claude-code",
         [f"db/migrations/001_{mod}.sql", f"src/models/{mod}.{ext}"],
         [f"Migration creates `{mod}` tables with workspace/tenant indexes", "Down migration rolls back cleanly from zero"],
         [mig_cmd]),
        ("U2", u2_t, "build", [], 2, "low", "codex",
         [f"api/openapi-{mod}.yaml", f"web/src/types/{mod}.ts"],
         ["OpenAPI schema passes strict linter", "Generated TypeScript client types compile with zero errors"],
         [f"npx @redocly/cli lint api/openapi-{mod}.yaml"]),
        ("U3", u3_t, "spike", [], 1, "high", "human",
         [f"docs/adr/001-{mod}-governance.md"],
         ["ADR specifies tenant isolation, error codes, and rollback invariants"],
         [f"test -f docs/adr/001-{mod}-governance.md"]),
        ("U4", u4_t, "build", ["U1", "U2"], 5, "high", "claude-code",
         [f"src/services/{mod}_service.{ext}", f"tests/test_{mod}_service.{ext}"],
         ["Idempotent domain mutations enforce invariants", "Invalid state transitions raise typed validation errors"],
         [svc_test]),
        ("U5", u5_t, "build", ["U1", "U2", "U3"], 5, "high", "claude-code",
         [f"src/routes/{mod}_routes.{ext}", f"src/middleware/auth_guard.{ext}", f"tests/test_{mod}_routes.{ext}"],
         ["Unauthenticated requests return HTTP 401", "Malformed inputs return HTTP 422 JSON error envelope"],
         [api_test, auth_test]),
        ("U6", u6_t, "build", ["U2"], 5, "medium", "cursor",
         [f"web/src/pages/{ui}.tsx", f"web/src/components/{ui}Panel.tsx"],
         ["Responsive layout verified at 375px and 1440px", "Loading skeleton, empty, and error states render"],
         [f"npm run test -- {ui.lower()}"]),
        ("U7", u7_t, "build", ["U4", "U5", "U6"], 3, "medium", "cursor",
         [f"web/src/lib/{mod}Client.ts", f"web/src/hooks/use{ui}.ts"],
         ["End-to-end flow completes cleanly against typed API endpoints", "401/422 responses surface actionable UI feedback"],
         [f"npm run test:e2e -- {mod}"]),
        ("U8", u8_t, "infra", ["U4", "U5"], 2, "low", "codex",
         [f"src/telemetry/{mod}_logger.{ext}", f".github/workflows/{mod}-ci.yml"],
         ["Every log entry is structured JSON with `request_id` and `tenant_id`", "CI workflow gates lint, typecheck, and unit tests"],
         [obs_test]),
    ]

    units = []
    for key, title, lane, deps, cx, risk, agent, files, acceptance, verify in plan:
        units.append({
            "key": key,
            "title": title,
            "lane": lane,
            "depends_on": deps,
            "complexity": cx,
            "risk": risk,
            "agent": agent,
            "files": files,
            "acceptance": acceptance,
            "verify": verify,
            "est_tokens": cx * 22000 + 18000,
            "brief": (
                f"**Goal:** {title} for *{title_text}*.\n\n"
                "**Execution Steps:**\n"
                "1. Read `AGENTS.md`, the mission specification charter, and linked Context Vault ADRs.\n"
                f"2. Restrict file modifications strictly to: `{', '.join(files)}`.\n"
                "3. Implement the cleanest solution satisfying every acceptance check below without altering sibling unit contracts.\n"
                "4. Execute the verification commands and submit `git diff` to the Meridian Review Gate.\n\n"
                "**Guardrails:** Never hardcode credentials, never concatenate raw SQL, and preserve `{error, message, request_id}` envelopes."
            ),
        })
    return json.dumps({"units": units})


_RISKY = [
    (r"\w*(api[_-]?key|_key|secret|password|token)\w*\s*[:=]\s*['\"][^'\"]{8,}|\b(sk_live_|sk-live-|sk-or-v1-|ghp_|xox[bp]-|AKIA[0-9A-Z]{12})", "critical", "Hard-coded credential or secret key", "Load secrets from environment variables and rotate the exposed key immediately."),
    (r"\beval\(|exec\(", "high", "Dynamic code execution (`eval`/`exec`)", "Replace dynamic execution with explicit parser or whitelisted dispatch."),
    (r"(SELECT|INSERT|UPDATE|DELETE)[^\n]*(\+\s*\w|\$\{|%s'|f\"|f')", "high", "SQL string concatenation (SQL injection risk)", "Use parameterized SQL queries (`$1`, `:param`, or ORM bindings)."),
    (r"dangerouslySetInnerHTML|innerHTML\s*=", "high", "Unsanitized HTML injection sink", "Sanitize HTML strictly or render escaped text nodes."),
    (r"console\.log\(|(?<!\w)print\(", "low", "Debug stdout statement left in production path", "Remove debug output or route through the structured JSON logger."),
    (r"\b(TODO|FIXME|XXX)\b", "medium", "Unresolved TODO/FIXME marker", "Complete the implementation before merge or track in a dedicated follow-up unit."),
    (r"except\s*:\s*pass|catch\s*\([^)]*\)\s*\{\s*\}", "medium", "Swallowed exception block", "Log the error with `request_id` context and return or re-raise a typed error."),
    (r"verify\s*=\s*False|rejectUnauthorized:\s*false", "high", "TLS certificate verification disabled", "Keep TLS verification enabled in all environments."),
]

_CRITERION_SYNONYMS = {
    "401": ["401", "unauthorized", "require_tenant_user", "auth"],
    "403": ["403", "forbidden", "permission", "tenant"],
    "422": ["422", "validation", "unprocessable"],
    "auth": ["auth", "401", "token", "user", "depends", "session", "permission"],
    "unauthenticated": ["401", "unauthorized", "not user", "require_"],
    "date": ["date", "from", "to", "range", "created_at", "timestamp"],
    "filter": ["filter", "where", "date_from", "date_to", "query", "from"],
    "sql": ["select", "query", "$1", "fetch_", "parameter", "db."],
    "parameterized": ["$1", "$2", "fetch_", "params", "tenant_id="],
    "secret": ["env", "os.environ", "process.env"],
    "test": ["def test_", "describe(", "it(", "assert ", "expect("],
    "tenant": ["tenant_id", "user_id", "rls", "workspace"],
    "idempotent": ["idempotency", "idempotent", "replay", "cache", "conflict"],
    "csv": ["csv", "escape", "export", "rows"],
}


def _in_unit_scope(path: str, allowed_patterns: List[str]) -> bool:
    if not allowed_patterns:
        return True
    norm = path.strip().lstrip("./")
    # Adding automated unit/integration tests for the assigned unit is always permitted
    if norm.startswith(("tests/", "test/", "__tests__/")) or re.search(r"(\.test\.|\.spec\.|test_)", norm, re.I):
        return True
    for pat in allowed_patterns:
        prefix = pat.strip().lstrip("./").split("*")[0].rstrip("/")
        if not prefix or norm == prefix or norm.startswith(prefix + "/") or norm.startswith(prefix):
            return True
    return False


def _criterion_evidenced(criterion: str, diff_lower: str, clean_safety: bool) -> bool:
    c_low = criterion.lower()
    # Safety negation checks like "No raw SQL concatenation or leaked secrets"
    if c_low.startswith(("no ", "zero ", "never ")) and any(k in c_low for k in ("secret", "sql", "leak", "credential", "injection")):
        return clean_safety

    tokens = [
        t for t in re.findall(r"[a-z0-9_]{3,}", c_low)
        if t not in {"the", "and", "for", "with", "that", "from", "into", "when", "all", "are", "must", "returns", "return", "respects"}
    ]
    if not tokens:
        return bool(diff_lower.strip())

    hits = 0
    for tok in tokens[:6]:
        candidates = _CRITERION_SYNONYMS.get(tok, [tok])
        if any(cand in diff_lower for cand in candidates):
            hits += 1
    threshold = 1 if len(tokens) <= 2 else max(1, min(2, len(tokens) // 2))
    return hits >= threshold


def _mock_review(inp: dict) -> str:
    diff = inp.get("diff", "")
    criteria = [c.strip(" -*[]x\t") for c in inp.get("criteria", "").splitlines() if c.strip(" -*[]x\t")]
    unit_files = inp.get("unit_files") or []
    added = [l[1:] for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++")]
    is_raw_snippet = False
    if not added and diff.strip():
        raw_lines = [l for l in diff.splitlines() if l.strip()]
        if raw_lines:
            added = raw_lines
            is_raw_snippet = True

    files = re.findall(r"^\+\+\+ b/(.+)$", diff, flags=re.M)
    touches_tests = any(re.search(r"(test|spec)", f, re.I) for f in files) or any(
        re.search(r"\bdef test_|\bit\(|\bdescribe\(|\bexpect\(|\bassert\b", l) for l in added
    )

    findings = []
    for pattern, sev, label, fix in _RISKY:
        for line in added:
            if re.search(pattern, line, flags=re.I):
                findings.append((sev, label, line.strip()[:84], fix))
                break

    if unit_files and files:
        out_of_scope = [f for f in files if not _in_unit_scope(f, unit_files)]
        if out_of_scope:
            findings.append((
                "medium",
                "Out-of-scope file modified",
                ", ".join(out_of_scope[:3]),
                f"Restrict changes strictly to unit file boundaries: {', '.join(unit_files[:3])}.",
            ))

    if added and not touches_tests:
        findings.append((
            "medium",
            "Missing automated test coverage",
            f"{len(added)} added line(s) across {len(files) or 1} file(s) with 0 test assertions",
            "Include unit or integration tests proving the acceptance criteria and failure paths.",
        ))

    severities = {f[0] for f in findings}
    clean_safety = not any(f[0] in ("critical", "high") for f in findings)

    if not added:
        verdict, why = "FAIL", "No added code or unified diff hunks were found; submit a unified `git diff` or implementation snippet."
    elif "critical" in severities:
        verdict, why = "FAIL", "Critical security or credential defect detected — merge is blocked."
    elif "high" in severities:
        verdict, why = "FAIL", "High-severity security or injection risk detected — remediate before merge."
    elif findings:
        verdict, why = "NEEDS CHANGES", "Core structure is close, but open quality or test findings must be resolved before merge."
    else:
        verdict, why = "PASS", "Every acceptance check and deterministic security invariant passed with diff evidence."

    diff_lower = "\n".join(added).lower()
    crit_lines = []
    for c in criteria or ["Code change is safe, scoped, and covered by automated assertions"]:
        hit = _criterion_evidenced(c, diff_lower, clean_safety)
        crit_lines.append(
            f"- {'✅' if hit else '⚠️'} **{c}** — "
            f"{'verified in submitted diff lines' if hit else 'not yet evidenced in diff; verify before merge'}"
        )

    find_lines = [
        f"{i}. **[{s.upper()}]** `{snip}` — **{label}**. *Remediation:* {fix}"
        for i, (s, label, snip, fix) in enumerate(findings, 1)
    ] or ["- Zero security, scope, or code-hygiene defects detected."]

    if touches_tests and verdict == "PASS":
        tests_note = "- Automated test assertions verified in submission (`touches_tests = true`). Keep regression suite green in CI."
    else:
        tests_note = (
            "- Add one positive test per acceptance criterion verifying expected status codes and payloads.\n"
            "- Add one negative test covering unauthenticated (`401`), unauthorized (`403`), or malformed (`422`) inputs."
        )

    source_desc = f"code snippet ({len(added)} line(s))" if is_raw_snippet else f"{len(files) or 1} file(s), {len(added)} added line(s)"
    return (
        f"VERDICT: {verdict}\n{why}\n\n"
        "## Criteria verification\n" + "\n".join(crit_lines)
        + "\n\n## Security & scope findings\n" + "\n".join(find_lines)
        + f"\n\n## Test coverage check\n{tests_note}\n\n"
        f"## Audit record\nDeterministic Review Gate audit of {source_desc}: **{verdict}**. "
        "Add a Gemini or OpenRouter key on the server to layer model-based semantic analysis on top of these checks."
    )


def _mock_ask(inp: dict) -> str:
    docs = inp.get("docs") or []
    question = (inp.get("question") or "").strip()
    if not docs:
        return (
            "No matching records were found in your **Context Vault**. "
            "Add your team's ADRs, API error standards, or deployment runbooks in the Archive tab (or load the starter records) and query again."
        )

    lines = [f"Grounded answer compiled from **{len(docs)} Context Vault record(s)**" + (f" for *\"{question}\"*:" if question else ":") + "\n"]
    for i, d in enumerate(docs, 1):
        title = d.get("title", "Vault Record")
        kind = d.get("source_type", "doc").upper()
        content = (d.get("content") or "").strip()
        bullets = [
            ln.strip(" -*\t")
            for ln in content.splitlines()
            if ln.strip().startswith(("- ", "* ", "1.", "2.", "3.", "4."))
        ]
        if bullets:
            summary_pts = "; ".join(bullets[:3])
            lines.append(f"- **{title}** (`{kind}`) [{i}]: {summary_pts}")
        else:
            excerpt = " ".join(content.split()[:42])
            lines.append(f"- **{title}** (`{kind}`) [{i}]: {excerpt}…")

        code_match = re.search(r"```[\w]*\n([\s\S]+?)```", content)
        if code_match and i == 1:
            snippet = code_match.group(0).strip()
            lines.append(f"\nCanonical reference from **[{i}] {title}**:\n{snippet}\n")

    lines.append("\n*Citations above link directly to your workspace Context Vault records.*")
    return "\n".join(lines)


def _mock_context(inp: dict) -> str:
    docs = inp.get("docs") or []
    mission = inp.get("mission") or {}
    overview = mission.get("description") or mission.get("intent") or "Repository instructions compiled from the Meridian Context Vault."
    stack = ", ".join(mission.get("stack") or [])
    refs = "\n".join(f"- **{d.get('title')}** (`{d.get('source_type', 'text')}`)" for d in docs) or "- Add ADRs, API rules, or runbooks in Context Vault."
    extracted_rules = []
    for d in docs[:6]:
        for line in (d.get("content") or "").splitlines():
            stripped = line.strip()
            if stripped.startswith(("- ", "* ")) and len(stripped) > 8:
                extracted_rules.append(stripped)
            if len(extracted_rules) >= 10:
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

## Standing engineering conventions
{rules_block}

## Multi-agent execution guardrails
- Never commit secrets, API keys, tokens, or `.env` files.
- Never edit an already-applied database migration; create a new reversible migration file instead.
- Do not modify files outside your assigned Meridian work unit scope; escalate cross-cutting contract edits to Wave 1.
- Preserve typed JSON error envelopes (`{{error, message, request_id}}`) across all endpoints.

## Definition of done
- Every verify command listed on the work unit passes on a clean checkout.
- The Meridian Review Gate returns `VERDICT: PASS` with zero critical or high-severity findings.
"""


def _mock_refine(inp: dict) -> str:
    intent = " ".join(inp.get("intent", "").split())
    dom = _detect_domain(intent)
    non_goal_sample = " ".join(dom["non_goals"][:2])
    return (
        f"Deliver {intent[:220].rstrip('.')}. "
        f"Core scenario: {dom['scenarios'][0]} "
        "Required invariants: strict input schema validation, authenticated workspace/tenant isolation, structured JSON error envelopes (`{error, message, request_id}`), "
        "responsive web UX (375px–1440px), and automated regression tests covering both happy-path and 401/422 failure modes. "
        f"Explicitly out of scope for v1: {non_goal_sample}"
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
