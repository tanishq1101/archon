"""Provider selection and the dev-token gate.

Both are decided from environment variables at import time, so each case runs
in a fresh interpreter instead of reloading modules inside the test process."""
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
PROBE = (
    "import json, dotenv; dotenv.load_dotenv = lambda *a, **k: None; "
    "from backend import config, auth; "
    "print(json.dumps({'provider': config.AI_PROVIDER, 'gemini': config.GEMINI_API_KEY, "
    "'openrouter': config.OPENROUTER_API_KEY, 'test_auth': auth.TEST_AUTH_ENABLED}))"
)


def probe(**env) -> dict:
    clean = {"PATH": os.environ.get("PATH", ""), "DATA_BACKEND": "memory", **env}
    out = subprocess.run([sys.executable, "-c", PROBE], cwd=ROOT, env=clean,
                         capture_output=True, text=True, check=True)
    return json.loads(out.stdout.strip().splitlines()[-1])


@pytest.mark.parametrize("name", [
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "Gemini_Key",
    "GEMNINI_API_KEY",
])
def test_gemini_key_is_found_under_common_names(name):
    result = probe(**{name: "test-gemini-key-000000000000"})
    assert result["provider"] == "gemini"
    assert result["gemini"] == "test-gemini-key-000000000000"


@pytest.mark.parametrize("key", ["AIzaSy-test-000000000000000000", "AQ.test-000000000000000000000"])
def test_gemini_key_pasted_into_openrouter_variable(key):
    result = probe(OPENROUTER_API_KEY=key)
    assert result["provider"] == "gemini"
    assert result["gemini"] == key
    assert result["openrouter"] == ""


def test_gemini_goes_first_even_when_openrouter_was_pinned():
    result = probe(GEMINI_API_KEY="test-gemini-key-000000000000",
                   OPENROUTER_API_KEY="sk-or-v1-test", AI_PROVIDER="openrouter")
    assert result["provider"] == "gemini"
    assert result["openrouter"] == "sk-or-v1-test"


def test_mock_can_still_be_forced():
    assert probe(GEMINI_API_KEY="test-gemini-key-000000000000", AI_PROVIDER="mock")["provider"] == "mock"


def test_dev_token_works_for_local_demo():
    assert probe()["test_auth"] is True


@pytest.mark.parametrize("env", [
    {"CLERK_JWKS_URL": "https://example.clerk.accounts.dev/.well-known/jwks.json"},
    {"ENVIRONMENT": "production", "DATA_BACKEND": "supabase", "SUPABASE_URL": "https://x.supabase.co",
     "SUPABASE_SERVICE_ROLE_KEY": "k", "CLERK_JWKS_URL": "https://x/jwks", "GEMINI_API_KEY": "g" * 30},
    {"VERCEL": "1", "GEMINI_API_KEY": "g" * 30},
])
def test_dev_token_is_rejected_next_to_anything_real(env):
    assert probe(**env)["test_auth"] is False


def test_dev_token_is_rejected_when_the_database_is_supabase():
    """The live deploy ran with ENVIRONMENT unset, so this must not depend on it."""
    code = (
        "import dotenv; dotenv.load_dotenv = lambda *a, **k: None; "
        "from backend import config; config.DATA_BACKEND = 'supabase'; "
        "from backend import auth; print(auth.TEST_AUTH_ENABLED)"
    )
    out = subprocess.run([sys.executable, "-c", code], cwd=ROOT,
                         env={"PATH": os.environ.get("PATH", ""), "DATA_BACKEND": "memory"},
                         capture_output=True, text=True, check=True)
    assert out.stdout.strip().splitlines()[-1] == "False"
