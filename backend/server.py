import os
import sys
import types

# Ensure imports of "backend.*" resolve correctly in flattened environments like Vercel
current_dir = os.path.dirname(os.path.abspath(__file__))
if "backend" not in sys.modules:
    backend_mock = types.ModuleType("backend")
    backend_mock.__path__ = [current_dir]
    sys.modules["backend"] = backend_mock

import asyncio
import time
import logging
import jwt
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, HTMLResponse, FileResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import structlog
from slowapi.errors import RateLimitExceeded

# Import config, auth, and database to trigger startup validation and connect client
from backend import ai_engine, config
from backend.auth import fetch_clerk_keys, TEST_AUTH_ENABLED, MOCK_USERS
from backend.database import db

# Import routers
from backend.routers.auth import router as auth_router
from backend.routers.missions import router as missions_router
from backend.routers.units import router as units_router
from backend.routers.vault import router as vault_router
from backend.routers.ai import router as ai_router
from backend.routers.stats import router as stats_router
from backend.routers.community import router as community_router
from backend.rate_limit import limiter

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer(),
    ],
    context_class=dict,
    logger_factory=structlog.PrintLoggerFactory(),
    wrapper_class=structlog.make_filtering_bound_logger(logging.INFO),
    cache_logger_on_first_use=True,
)
struct_logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await fetch_clerk_keys()
    logger.info("Meridian backend started (data=%s, ai=%s, env=%s)", db.backend, config.AI_PROVIDER, config.ENVIRONMENT)
    yield


# Initialize FastAPI
app = FastAPI(
    title="Meridian API",
    description="Engineering control plane for AI coding agents: specs, parallel work graphs, context vaults, and deterministic review gates.",
    version="2.1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Register rate limiter with state
app.state.limiter = limiter

# ========== CORS CONFIGURATION ==========
allow_origins = list(config.CORS_ORIGINS)
if not (config.IS_PRODUCTION or config.IS_HOSTED):
    allow_origins += [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ========== STRUCTURED LOGGING & SECURITY HEADERS MIDDLEWARE ==========
@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start_time = time.time()

    user_id = None
    auth_header = request.headers.get("Authorization", "")
    token = auth_header[7:] if auth_header.startswith("Bearer ") else None
    if token:
        try:
            if TEST_AUTH_ENABLED and token in MOCK_USERS:
                user_id = MOCK_USERS[token]["id"]
            else:
                unverified = jwt.decode(token, options={"verify_signature": False})
                user_id = unverified.get("sub")
        except Exception:
            pass

    response = await call_next(request)
    duration = time.time() - start_time

    # Production security headers
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

    struct_logger.info(
        "request_processed",
        path=request.url.path,
        method=request.method,
        user_id=user_id,
        status_code=response.status_code,
        duration_sec=f"{duration:.4f}",
    )
    return response


# ========== CENTRALIZED EXCEPTION HANDLERS ==========
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": "HTTPException", "message": exc.detail},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    msg = "; ".join([f"{'.'.join(str(l) for l in err['loc'])}: {err['msg']}" for err in errors])
    return JSONResponse(
        status_code=422,
        content={"error": "ValidationError", "message": msg},
    )


@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"error": "RateLimitExceeded", "message": "Rate limit exceeded. Please try again later."},
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    # Log the full detail server-side only; never leak internals to clients.
    logger.exception("Unhandled server exception")
    return JSONResponse(
        status_code=500,
        content={"error": "InternalServerError", "message": "An internal server error occurred."},
    )


# ========== HEALTH CHECK ==========
_db_probe = {"at": 0.0, "ok": True}
DB_PROBE_TTL = 15.0  # seconds; the console polls every 30s per open tab


async def _db_ok() -> bool:
    """Cheap storage round-trip, cached so health polling stays light."""
    now = time.monotonic()
    if now - _db_probe["at"] < DB_PROBE_TTL:
        return _db_probe["ok"]
    try:
        await db.events.count({"user_id": "__healthcheck__"})
        ok = True
    except Exception as err:  # noqa: BLE001 - report, never raise from health
        logger.warning("Health probe: storage unreachable: %s", err)
        ok = False
    _db_probe.update(at=now, ok=ok)
    return ok


@app.get("/healthz", tags=["Health"])
@app.get("/api/health", tags=["Health"])
async def healthz():
    db_ok, ai_status = await asyncio.gather(_db_ok(), ai_engine.provider_status())
    return JSONResponse(
        status_code=200 if db_ok else 503,
        content={
            "service": "meridian",
            "status": "OK" if db_ok else "DEGRADED",
            "data": db.backend,
            "db": "ok" if db_ok else "error",
            "ai": config.AI_PROVIDER,
            "ai_status": ai_status,
            "auth": "clerk" if config.CLERK_JWKS_URL else "dev",
            "version": app.version,
        },
    )


# ========== INCLUDE ROUTERS ==========
app.include_router(auth_router, prefix="/api")
app.include_router(missions_router, prefix="/api")
app.include_router(units_router, prefix="/api")
app.include_router(vault_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(stats_router, prefix="/api")
app.include_router(community_router, prefix="/api")

# ========== SERVE BUILT FRONTEND ==========
# Optional single-process deploy: serve frontend/dist when it exists.
REPO_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = REPO_ROOT / "frontend" / "dist"
if (DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="assets")


@app.get("/{catchall:path}", response_class=HTMLResponse, include_in_schema=False)
async def serve_frontend(request: Request, catchall: str):
    if catchall.startswith(("api", "docs", "openapi.json")):
        raise StarletteHTTPException(status_code=404, detail="Not Found")
    file_path = (DIST_DIR / catchall).resolve()
    if catchall and file_path.is_file() and DIST_DIR.resolve() in file_path.parents:
        return FileResponse(file_path)
    index_path = DIST_DIR / "index.html"
    if index_path.exists():
        return FileResponse(index_path, headers={"Cache-Control": "no-cache"})
    return HTMLResponse("Frontend build not found. Run `npm run build` in frontend/.")


if __name__ == "__main__":
    import uvicorn
    # Start the server on port 8000 with auto-reload enabled
    uvicorn.run("backend.server:app", host="127.0.0.1", port=8000, reload=True)
