"""Runtime configuration.

Meridian runs in two modes:

  production   Supabase, Clerk and an AI key (Gemini or OpenRouter) are all
               required. Missing values abort startup so a misconfigured deploy
               fails loudly.
  development  Anything missing degrades gracefully: no Supabase -> local
               persistent SQLite store (or in-memory in tests), no AI key ->
               deterministic domain-aware engine, no Clerk JWKS -> dev
               `mock_test_token` authenticates local sessions. This lets the
               entire platform (and the test suite) run with zero external accounts.
"""
import os
import re
import sys
import logging
from pathlib import Path
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

ENVIRONMENT = os.environ.get("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT == "production"
IS_HOSTED = bool(os.environ.get("VERCEL"))

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
CLERK_JWKS_URL = os.environ.get("CLERK_JWKS_URL", "")
_GEMINI_KEY_NAMES = (
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GOOGLE_GEMINI_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GEMINI_KEY",
)


def _csv(name: str, default: str) -> list:
    return [m.strip() for m in os.environ.get(name, default).split(",") if m.strip()]


def _find_gemini_key() -> str:
    """The standard names first, then anything that is evidently a Gemini key
    under a different spelling (dashboards accept any variable name)."""
    for name in _GEMINI_KEY_NAMES:
        value = os.environ.get(name, "").strip()
        if value:
            return value
    for name, value in sorted(os.environ.items()):
        if re.search(r"gem(ini|nini|ni)", name, re.I) and re.search(r"key|api|token", name, re.I):
            if len(value.strip()) >= 20:
                return value.strip()
    return ""


OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
GEMINI_API_KEY = _find_gemini_key()
# A Google key saved under the OpenRouter name would only ever get a 401 there.
if OPENROUTER_API_KEY.startswith(("AIza", "AQ.")):
    GEMINI_API_KEY = GEMINI_API_KEY or OPENROUTER_API_KEY
    OPENROUTER_API_KEY = ""

# `gemini-flash-latest` is Google's moving alias for the current Flash model.
# The rest are tried when it is rate limited, overloaded or withdrawn.
GEMINI_MODELS = [os.environ.get("GEMINI_MODEL", "").strip() or "gemini-flash-latest"] + _csv(
    "GEMINI_FALLBACK_MODELS",
    "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite",
)
DEFAULT_MODEL = os.environ.get("AI_MODEL", "google/gemini-2.5-flash")
FALLBACK_MODELS = _csv("AI_FALLBACK_MODELS", "deepseek/deepseek-chat")

_DEFAULT_SQLITE_PATH = (
    "/tmp/meridian.db" if os.environ.get("VERCEL") else str(ROOT_DIR / ".data" / "meridian.db")
)
SQLITE_PATH = Path(os.environ.get("SQLITE_PATH", _DEFAULT_SQLITE_PATH)).expanduser()

# "supabase" | "sqlite" | "memory".
# Defaults to supabase when credentials exist, otherwise persistent sqlite locally.
DATA_BACKEND = os.environ.get("DATA_BACKEND", "").strip().lower() or (
    "supabase" if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY else "sqlite"
)
# "gemini" | "openrouter" | "mock". Gemini is used first whenever its key exists,
# with OpenRouter as the fallback. AI_PROVIDER=mock forces the local engine.
if os.environ.get("AI_PROVIDER", "").strip().lower() == "mock":
    AI_PROVIDER = "mock"
elif GEMINI_API_KEY:
    AI_PROVIDER = "gemini"
elif OPENROUTER_API_KEY:
    AI_PROVIDER = "openrouter"
else:
    AI_PROVIDER = "mock"

# Comma-separated list of extra allowed CORS origins.
CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]

if IS_PRODUCTION:
    missing = [
        name
        for name, value in {
            "SUPABASE_URL": SUPABASE_URL,
            "SUPABASE_SERVICE_ROLE_KEY": SUPABASE_SERVICE_ROLE_KEY,
            "CLERK_JWKS_URL": CLERK_JWKS_URL,
            "GEMINI_API_KEY or OPENROUTER_API_KEY": GEMINI_API_KEY or OPENROUTER_API_KEY,
        }.items()
        if not value
    ]
    if missing:
        logger.critical("Missing required environment variables: %s", ", ".join(missing))
        sys.exit(1)
    if DATA_BACKEND != "supabase" or AI_PROVIDER == "mock":
        logger.critical("Production requires DATA_BACKEND=supabase and a real AI provider.")
        sys.exit(1)
else:
    if DATA_BACKEND == "sqlite":
        logger.info("DATA_BACKEND=sqlite: persisting local workspace data to %s", SQLITE_PATH)
    elif DATA_BACKEND == "memory":
        logger.warning("DATA_BACKEND=memory: data lives in process memory and is lost on restart.")
    if AI_PROVIDER == "mock":
        logger.warning("AI_PROVIDER=mock: using deterministic local domain-aware engine.")
    if not CLERK_JWKS_URL:
        logger.warning("CLERK_JWKS_URL not set: Clerk sign-in cannot be verified.")
