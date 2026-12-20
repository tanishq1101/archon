"""Runtime configuration.

Archon can run in two modes:

  production   Postgres (DATABASE_URL) + Clerk + OpenRouter are all required.
               Missing values abort startup so a misconfigured deploy fails loudly.
  development  Anything missing degrades gracefully: no DATABASE_URL -> in-memory
               store, no OpenRouter key -> deterministic mock AI, no Clerk JWKS
               -> only the dev `mock_test_token` works. This lets the whole app
               (and the test suite) run with zero external accounts.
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

# Postgres connection string, e.g. Neon's pooled URL:
# postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/archon?sslmode=require
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
CLERK_JWKS_URL = os.environ.get("CLERK_JWKS_URL", "")
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
DEFAULT_MODEL = os.environ.get("AI_MODEL", "google/gemini-2.5-flash")
FALLBACK_MODELS = [
    m.strip()
    for m in os.environ.get("AI_FALLBACK_MODELS", "deepseek/deepseek-chat").split(",")
    if m.strip()
]

# "postgres" | "memory". Defaults to postgres when DATABASE_URL is set.
DATA_BACKEND = os.environ.get("DATA_BACKEND", "").strip().lower() or (
    "postgres" if DATABASE_URL else "memory"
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
            "DATABASE_URL": DATABASE_URL,
            "CLERK_JWKS_URL": CLERK_JWKS_URL,
            "OPENROUTER_API_KEY": OPENROUTER_API_KEY,
        }.items()
        if not value
    ]
    if missing:
        logger.critical("Missing required environment variables: %s", ", ".join(missing))
        sys.exit(1)
    if DATA_BACKEND != "postgres" or AI_PROVIDER != "openrouter":
        logger.critical("Production requires DATA_BACKEND=postgres and AI_PROVIDER=openrouter.")
        sys.exit(1)
else:
    if DATA_BACKEND == "memory":
        logger.warning("DATA_BACKEND=memory: data lives in process memory and is lost on restart.")
    if AI_PROVIDER == "mock":
        logger.warning("AI_PROVIDER=mock: AI responses are deterministic placeholders.")
    if not CLERK_JWKS_URL:
        logger.warning("CLERK_JWKS_URL not set: only the dev mock_test_token will authenticate.")
