"""Runtime configuration.

Meridian runs in two modes:

  production   Supabase + Clerk + OpenRouter are all required. Missing values
               abort startup so a misconfigured deploy fails loudly.
  development  Anything missing degrades gracefully: no Supabase -> local
               persistent SQLite store (or in-memory in tests), no OpenRouter
               key -> deterministic domain-aware engine, no Clerk JWKS -> dev
               `mock_test_token` authenticates local sessions. This lets the
               entire platform (and the test suite) run with zero external accounts.
"""
import os
import sys
import logging
from pathlib import Path
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

ENVIRONMENT = os.environ.get("ENVIRONMENT", "development").strip().lower()
IS_PRODUCTION = ENVIRONMENT == "production"

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
CLERK_JWKS_URL = os.environ.get("CLERK_JWKS_URL", "")
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
DEFAULT_MODEL = os.environ.get("AI_MODEL", "google/gemini-2.5-flash")
FALLBACK_MODELS = [
    m.strip()
    for m in os.environ.get("AI_FALLBACK_MODELS", "deepseek/deepseek-chat").split(",")
    if m.strip()
]

_DEFAULT_SQLITE_PATH = (
    "/tmp/meridian.db" if os.environ.get("VERCEL") else str(ROOT_DIR / ".data" / "meridian.db")
)
SQLITE_PATH = Path(os.environ.get("SQLITE_PATH", _DEFAULT_SQLITE_PATH)).expanduser()

# "supabase" | "sqlite" | "memory".
# Defaults to supabase when credentials exist, otherwise persistent sqlite locally.
DATA_BACKEND = os.environ.get("DATA_BACKEND", "").strip().lower() or (
    "supabase" if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY else "sqlite"
)
# "openrouter" | "mock". Defaults to openrouter when a key exists.
AI_PROVIDER = os.environ.get("AI_PROVIDER", "").strip().lower() or (
    "openrouter" if OPENROUTER_API_KEY else "mock"
)

# Comma-separated list of extra allowed CORS origins.
CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]

if IS_PRODUCTION:
    missing = [
        name
        for name, value in {
            "SUPABASE_URL": SUPABASE_URL,
            "SUPABASE_SERVICE_ROLE_KEY": SUPABASE_SERVICE_ROLE_KEY,
            "CLERK_JWKS_URL": CLERK_JWKS_URL,
            "OPENROUTER_API_KEY": OPENROUTER_API_KEY,
        }.items()
        if not value
    ]
    if missing:
        logger.critical("Missing required environment variables: %s", ", ".join(missing))
        sys.exit(1)
    if DATA_BACKEND != "supabase" or AI_PROVIDER != "openrouter":
        logger.critical("Production requires DATA_BACKEND=supabase and AI_PROVIDER=openrouter.")
        sys.exit(1)
else:
    if DATA_BACKEND == "sqlite":
        logger.info("DATA_BACKEND=sqlite: persisting local workspace data to %s", SQLITE_PATH)
    elif DATA_BACKEND == "memory":
        logger.warning("DATA_BACKEND=memory: data lives in process memory and is lost on restart.")
    if AI_PROVIDER == "mock":
        logger.warning("AI_PROVIDER=mock: using deterministic local domain-aware engine.")
    if not CLERK_JWKS_URL:
        logger.warning("CLERK_JWKS_URL not set: only the dev mock_test_token will authenticate.")
