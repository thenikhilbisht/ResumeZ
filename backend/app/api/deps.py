
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import decode_access_token, token_revocation_store
from app.models import User


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.api_v1_prefix}/auth/token"
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(token)
        # Dedicated admin tokens cannot be used as normal user accounts
        if payload.get("role") == "admin":
            raise unauthorized
        user_id = int(payload["sub"])
    except (InvalidTokenError, ValueError, TypeError, KeyError):
        raise unauthorized

    user = db.get(User, user_id)

    if user is None or not user.is_active:
        raise unauthorized

    return user


def get_current_admin(
    token: str = Depends(oauth2_scheme),
) -> dict:
    """
    Authenticate and authorize an administrator token.
    Returns HTTP 401 for unauthenticated/expired/revoked tokens.
    Returns HTTP 403 for authenticated non-admin users or unconfigured admin.
    """
    unauthorized = HTTPException(
        status_code=401,
        detail="Invalid or expired admin authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(token)
    except (InvalidTokenError, ValueError, TypeError, KeyError):
        raise unauthorized

    # Check if the token or jti was explicitly revoked via logout
    token_id = payload.get("jti") or token
    if token_revocation_store.is_revoked(token_id):
        raise unauthorized

    # Enforce role separation: normal users with valid tokens get 403 Forbidden
    role = payload.get("role")
    token_type = payload.get("type")
    if role != "admin" or token_type != "admin_access":
        raise HTTPException(
            status_code=403,
            detail="Administrator privileges required.",
        )

    # Fail securely if admin configuration is missing
    configured_admin = settings.admin_email.strip().lower()
    if not configured_admin:
        raise HTTPException(
            status_code=403,
            detail="Administrator access is unconfigured.",
        )

    admin_email = str(payload.get("sub", "")).strip().lower()
    if not admin_email or admin_email != configured_admin:
        raise HTTPException(
            status_code=403,
            detail="Administrator privileges required.",
        )

    return {
        "email": admin_email,
        "role": "admin",
        "jti": payload.get("jti"),
        "token": token,
    }

