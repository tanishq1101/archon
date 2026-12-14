"""Per-user rate limiting for AI endpoints (IP fallback when unauthenticated)."""
import jwt
from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from backend.auth import MOCK_USERS, TEST_AUTH_ENABLED


def rate_limit_key(request: Request) -> str:
    auth_header = request.headers.get("Authorization", "")
    token = auth_header[7:] if auth_header.startswith("Bearer ") else None
    if token:
        if TEST_AUTH_ENABLED and token in MOCK_USERS:
            return f"user:{MOCK_USERS[token]['id']}"
        try:
            sub = jwt.decode(token, options={"verify_signature": False}).get("sub")
            if sub:
                return f"user:{sub}"
        except jwt.PyJWTError:
            pass
    return get_remote_address(request)


limiter = Limiter(key_func=rate_limit_key)
