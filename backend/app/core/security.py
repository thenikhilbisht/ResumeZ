
import secrets
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from app.core.config import settings


password_hash = PasswordHash.recommended()

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


# ---------------------------------------------------------------------------
# Token Revocation Store (Thread-safe, in-memory)
# ---------------------------------------------------------------------------
class TokenRevocationStore:
    """Tracks revoked tokens (e.g., on logout) to enforce session termination."""

    def __init__(self) -> None:
        self._revoked: dict[str, float] = {}  # token_identifier -> expiry_timestamp
        self._lock = threading.Lock()

    def revoke(self, token_identifier: str, expiry_timestamp: float | None = None) -> None:
        if not token_identifier:
            return
        if expiry_timestamp is None:
            # Default to 2 hours from now if no expiry provided
            expiry_timestamp = time.time() + 7200

        with self._lock:
            self._prune_unlocked()
            self._revoked[token_identifier] = expiry_timestamp

    def is_revoked(self, token_identifier: str) -> bool:
        if not token_identifier:
            return False
        with self._lock:
            self._prune_unlocked()
            return token_identifier in self._revoked

    def _prune_unlocked(self) -> None:
        now = time.time()
        expired_keys = [k for k, exp in self._revoked.items() if exp <= now]
        for k in expired_keys:
            self._revoked.pop(k, None)


token_revocation_store = TokenRevocationStore()


# ---------------------------------------------------------------------------
# Admin Login Rate Limiter (Brute-force protection, sliding window)
# ---------------------------------------------------------------------------
class AdminRateLimiter:
    """In-memory rate limiter tracking failed admin login attempts."""

    def __init__(self) -> None:
        self._failed_attempts: dict[str, list[float]] = {}  # key -> list of failure timestamps
        self._lock = threading.Lock()

    def is_rate_limited(
        self,
        key: str,
        max_attempts: int | None = None,
        window_seconds: int | None = None,
    ) -> tuple[bool, int]:
        max_attempts = max_attempts or settings.admin_rate_limit_max_attempts
        window_seconds = window_seconds or (settings.admin_rate_limit_window_minutes * 60)

        now = time.time()
        cutoff = now - window_seconds


        with self._lock:
            attempts = [t for t in self._failed_attempts.get(key, []) if t > cutoff]
            self._failed_attempts[key] = attempts

            if len(attempts) >= max_attempts:
                # Calculate remaining seconds until oldest attempt expires
                oldest = min(attempts)
                retry_after = max(1, int(oldest + window_seconds - now))
                return True, retry_after

            return False, 0


    def record_failure(self, key: str) -> None:
        now = time.time()
        with self._lock:
            if key not in self._failed_attempts:
                self._failed_attempts[key] = []
            self._failed_attempts[key].append(now)

    def record_success(self, key: str) -> None:
        with self._lock:
            self._failed_attempts.pop(key, None)

    def reset(self) -> None:
        with self._lock:
            self._failed_attempts.clear()


admin_rate_limiter = AdminRateLimiter()


# ---------------------------------------------------------------------------
# Password and Token Helpers
# ---------------------------------------------------------------------------
def hash_password(password: str) -> str:
    """Convert a plain-text password into a secure hash."""
    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """Check a password against its stored hash."""
    return password_hash.verify(
        plain_password,
        hashed_password,
    )


def create_access_token(subject: str) -> str:
    """Create a signed JWT access token for a normal user."""
    secret = settings.jwt_secret_key.get_secret_value()

    if not secret:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": subject,
        "exp": expires_at,
    }

    return jwt.encode(
        payload,
        secret,
        algorithm=ALGORITHM,
    )


def create_admin_access_token(
    admin_email: str,
    expires_minutes: int | None = None,
) -> str:
    """Create a signed JWT access token specifically for an administrator."""
    secret = settings.jwt_secret_key.get_secret_value()

    if not secret:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    expire_delta = timedelta(
        minutes=expires_minutes or settings.admin_session_expire_minutes
    )
    expires_at = datetime.now(timezone.utc) + expire_delta

    payload = {
        "sub": admin_email.strip().lower(),
        "role": "admin",
        "type": "admin_access",
        "jti": str(uuid.uuid4()),
        "exp": expires_at,
        "iat": datetime.now(timezone.utc),
    }

    return jwt.encode(
        payload,
        secret,
        algorithm=ALGORITHM,
    )


def decode_access_token(token: str) -> dict:
    """Verify a JWT and return its claims."""
    secret = settings.jwt_secret_key.get_secret_value()

    if not secret:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")

    return jwt.decode(
        token,
        secret,
        algorithms=[ALGORITHM],
        options={"require": ["sub", "exp"]},
    )


def verify_admin_credentials(
    email: str,
    password: str,
) -> tuple[bool, str | None]:
    """
    Safely verify administrator credentials.
    Returns: (is_valid, error_code)
      error_code may be:
        - "NOT_CONFIGURED" if admin credentials are not set on server
        - "INVALID_CREDENTIALS" if email or password do not match
        - None if valid
    """
    configured_email = settings.admin_email.strip().lower()
    configured_hash = settings.admin_password_hash.get_secret_value().strip()
    configured_plain = settings.admin_password.get_secret_value().strip()

    # Admin access must be explicitly configured
    if not configured_email or (not configured_hash and not configured_plain):
        return False, "NOT_CONFIGURED"

    candidate_email = (email or "").strip().lower()
    if not secrets.compare_digest(candidate_email, configured_email):
        return False, "INVALID_CREDENTIALS"

    # Priority 1: Check argon2/recommended password hash
    if configured_hash:
        try:
            if verify_password(password, configured_hash):
                return True, None
        except Exception:
            pass

    # Priority 2: Check securely provisioned plain password
    if configured_plain:
        if secrets.compare_digest(password, configured_plain):
            return True, None

    return False, "INVALID_CREDENTIALS"


