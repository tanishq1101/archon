"""Tests run fully in-process: in-memory storage, mock AI, dev auth token.
No Supabase, Clerk or OpenRouter account is needed."""
import os
import sys
from pathlib import Path

os.environ["ENVIRONMENT"] = "test"
os.environ["DATA_BACKEND"] = "memory"
os.environ["AI_PROVIDER"] = "mock"
os.environ.pop("CLERK_JWKS_URL", None)
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from backend.server import app  # noqa: E402
from backend.rate_limit import limiter  # noqa: E402

limiter.enabled = False

USER_A = {"Authorization": "Bearer mock_test_token"}
USER_B = {"Authorization": "Bearer mock_test_token_2"}


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


def sse_text(body: str) -> str:
    import json
    out = []
    for line in body.splitlines():
        if line.startswith("data: ") and line != "data: [DONE]":
            payload = json.loads(line[6:])
            out.append(payload.get("choices", [{}])[0].get("delta", {}).get("content") or "")
    return "".join(out)
