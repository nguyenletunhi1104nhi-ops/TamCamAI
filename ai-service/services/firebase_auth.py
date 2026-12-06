"""Firebase ID-token authentication, independent of gateway/network controls."""

import os
from functools import lru_cache, partial

import requests
from cachecontrol import CacheControl
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import TransportError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2.id_token import verify_firebase_token
from .request_limits import REQUEST_LIMITS


bearer = HTTPBearer(auto_error=False)


@lru_cache(maxsize=1)
def certificate_transport():
    # Honour Google's certificate cache headers instead of fetching on every call.
    return partial(GoogleRequest(session=CacheControl(requests.Session())), timeout=5)


def require_firebase_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> dict:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Missing Firebase ID token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    project_id = os.getenv("FIREBASE_PROJECT_ID", "tamcam---ai")
    try:
        claims = verify_firebase_token(
            credentials.credentials,
            certificate_transport(),
            audience=project_id,
        )
        if claims.get("iss") != f"https://securetoken.google.com/{project_id}":
            raise ValueError("Invalid Firebase issuer")
        uid = claims.get("sub")
        if not isinstance(uid, str) or not uid or len(uid) > 128:
            raise ValueError("Invalid Firebase subject")
    except (TransportError, requests.RequestException):
        raise HTTPException(status_code=503, detail="Token verification is temporarily unavailable.") from None
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase ID token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    if request.url.path not in ("/skills", "/health") or request.query_params.get("probe"):
        REQUEST_LIMITS.admit(uid)
    request.state.firebase_user = {**claims, "uid": uid}
    return request.state.firebase_user
