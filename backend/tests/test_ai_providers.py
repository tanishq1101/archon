"""Gemini and OpenRouter calls, with the network replaced by a mock transport."""
import asyncio
import json

import httpx
import pytest

from backend import ai_engine, config

MESSAGES = [{"role": "user", "content": "hi"}]


def chunk(text):
    return "data: " + json.dumps({"choices": [{"delta": {"content": text}}]}) + "\n\n"


@pytest.fixture
def providers(monkeypatch):
    """Configure both providers and record every outgoing request."""
    monkeypatch.setattr(config, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "or-key")
    monkeypatch.setattr(config, "GEMINI_MODELS", ["gemini-a", "gemini-b"])
    monkeypatch.setattr(config, "DEFAULT_MODEL", "or/a")
    monkeypatch.setattr(config, "FALLBACK_MODELS", [])
    calls = []
    real_client = httpx.AsyncClient

    def install(handler):
        def record(request):
            body = json.loads(request.content) if request.content else {}
            calls.append((request.url.host, body))
            return handler(request.url.host, body)

        monkeypatch.setattr(ai_engine.httpx, "AsyncClient",
                            lambda **kw: real_client(transport=httpx.MockTransport(record), **kw))
        return calls

    return install


def collect(kind="spec"):
    async def run():
        return "".join([line async for line in ai_engine.stream(kind, MESSAGES, {})])

    return asyncio.run(run())


def ok_json(text):
    return httpx.Response(200, json={"choices": [{"message": {"content": text}}]})


def test_gemini_is_called_first_with_its_own_key_and_endpoint(providers):
    calls = providers(lambda host, body: httpx.Response(200, text=chunk("hello") + "data: [DONE]\n\n"))
    out = collect()
    assert "hello" in out and out.rstrip().endswith("data: [DONE]")
    host, body = calls[0]
    assert host == "generativelanguage.googleapis.com"
    assert body["model"] == "gemini-a"
    assert body["reasoning_effort"] == "low"
    assert body["max_tokens"] >= 8000


def test_quota_on_one_model_moves_to_the_next(providers):
    def handler(host, body):
        if body["model"] == "gemini-a":
            return httpx.Response(429, json={"error": {"message": "quota"}})
        return ok_json("second")

    calls = providers(handler)
    assert asyncio.run(ai_engine.complete("decompose", MESSAGES, {})) == "second"
    assert [c[1]["model"] for c in calls] == ["gemini-a", "gemini-b"]


def test_rejected_key_skips_the_rest_of_gemini_and_uses_openrouter(providers):
    def handler(host, body):
        if host == "generativelanguage.googleapis.com":
            return httpx.Response(400, json={"error": {"message": "Please pass a valid API key"}})
        return ok_json("from openrouter")

    calls = providers(handler)
    assert asyncio.run(ai_engine.complete("decompose", MESSAGES, {})) == "from openrouter"
    assert [c[1]["model"] for c in calls] == ["gemini-a", "or/a"]


def test_unsupported_option_is_retried_without_it(providers):
    def handler(host, body):
        if "reasoning_effort" in body:
            return httpx.Response(400, json={"error": {"message": "Unknown field"}})
        return ok_json("plain")

    calls = providers(handler)
    assert asyncio.run(ai_engine.complete("decompose", MESSAGES, {})) == "plain"
    assert [c[1]["model"] for c in calls] == ["gemini-a", "gemini-a"]


def test_empty_stream_falls_through_to_the_next_model(providers):
    def handler(host, body):
        if body["model"] == "gemini-a":
            return httpx.Response(200, text="data: " + json.dumps({"choices": [{"delta": {}}]}) + "\n\ndata: [DONE]\n\n")
        return httpx.Response(200, text=chunk("real answer") + "data: [DONE]\n\n")

    providers(handler)
    assert "real answer" in collect()


def test_failure_after_text_started_does_not_replay_the_answer(providers):
    class Broken(httpx.AsyncByteStream):
        async def __aiter__(self):
            yield chunk("half an ans").encode()
            raise httpx.ReadError("connection dropped")

    calls = providers(lambda host, body: httpx.Response(200, stream=Broken()))
    out = collect()
    assert out.count("half an ans") == 1
    assert '"error"' in out
    assert len(calls) == 1


@pytest.mark.parametrize("status,needle", [
    (429, "rate limit"),
    (402, "credits"),
    (401, "API key"),
])
def test_failures_say_what_to_fix(providers, status, needle):
    providers(lambda host, body: httpx.Response(status, json={"error": {"message": "nope"}}))
    with pytest.raises(ai_engine.AIError) as err:
        asyncio.run(ai_engine.complete("decompose", MESSAGES, {}))
    assert needle.lower() in str(err.value).lower()
    assert needle.lower() in collect().lower()


async def _slow_reply():
    await asyncio.sleep(1)
    return ok_json("too late")


def test_hung_model_is_abandoned_for_the_next(providers, monkeypatch):
    monkeypatch.setattr(ai_engine, "ATTEMPT_TIMEOUT", 0.2)
    calls = providers(lambda host, body: _slow_reply() if body["model"] == "gemini-a" else ok_json("second"))
    assert asyncio.run(ai_engine.complete("decompose", MESSAGES, {})) == "second"
    assert [c[1]["model"] for c in calls] == ["gemini-a", "gemini-b"]


def test_completion_gives_up_when_the_time_budget_is_spent(providers, monkeypatch):
    monkeypatch.setattr(ai_engine, "ATTEMPT_TIMEOUT", 0.2)
    monkeypatch.setattr(ai_engine, "COMPLETE_BUDGET", 0.3)
    calls = providers(lambda host, body: _slow_reply())
    with pytest.raises(ai_engine.AIError):
        asyncio.run(ai_engine.complete("decompose", MESSAGES, {}))
    assert [c[1]["model"] for c in calls] == ["gemini-a", "gemini-b"]


def test_budget_leaves_a_third_model_a_full_turn():
    # Seen in production: two models hung and only the third answered.
    assert ai_engine.COMPLETE_BUDGET >= 3 * ai_engine.ATTEMPT_TIMEOUT


def test_silent_stream_is_abandoned_for_the_next(providers, monkeypatch):
    monkeypatch.setattr(ai_engine, "FIRST_TOKEN_TIMEOUT", 0.2)

    class Silent(httpx.AsyncByteStream):
        async def __aiter__(self):
            yield b": waiting\n\n"
            await asyncio.sleep(5)

    def handler(host, body):
        if body["model"] == "gemini-a":
            return httpx.Response(200, stream=Silent())
        return httpx.Response(200, text=chunk("real answer") + "data: [DONE]\n\n")

    calls = providers(handler)
    assert "real answer" in collect()
    assert [c[1]["model"] for c in calls] == ["gemini-a", "gemini-b"]


def test_stream_that_stalls_after_text_reports_it(providers, monkeypatch):
    monkeypatch.setattr(ai_engine, "STALL_TIMEOUT", 0.2)

    class Stalls(httpx.AsyncByteStream):
        async def __aiter__(self):
            yield chunk("half").encode()
            await asyncio.sleep(5)

    providers(lambda host, body: httpx.Response(200, stream=Stalls()))
    out = collect()
    assert "half" in out and '"error"' in out


def test_titles_are_read_from_a_plan_still_being_written():
    partial = '{"units": [{"key": "U1", "title": "Add \\"tenant\\" column", "files": []}, {"key": "U2", "title": "Write the A'
    assert ai_engine.titles_so_far(partial) == ['Add "tenant" column']
