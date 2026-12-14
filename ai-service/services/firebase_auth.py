"""Firebase ID-token authentication, independent of gateway/network controls."""

import os
from functools import lru_cache, partial
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from threading import Lock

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
    return BoundedCertificateTransport()


class BoundedCertificateTransport:
    """One public-certificate fetch in flight, with a wall-clock caller deadline.

    Socket timeouts apply to each DNS address, so they do not bound a whole
    request on dual-stack networks. A slow fetch can finish into the HTTP cache
    for a later retry, while callers fail closed instead of waiting indefinitely.
    No Firebase tokens or private user data are sent through this transport.
    """
    def __init__(self, network_request=None, timeout_seconds=5):
        self.network_request = network_request or partial(
            GoogleRequest(session=CacheControl(requests.Session())), timeout=(2, 3))
        self.timeout_seconds = timeout_seconds
        self.executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="firebase-certificates")
        self.lock, self.pending = Lock(), None

    def __call__(self, url, method="GET", **kwargs):
        if url != "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com" or method != "GET" or kwargs:
            raise TransportError("Unsupported public certificate request")
        with self.lock:
            if self.pending is None or self.pending.done():
                self.pending = self.executor.submit(self.network_request, url, method="GET")
            pending = self.pending
        try:
            return pending.result(timeout=self.timeout_seconds)
        except FutureTimeout:
            raise TransportError("Public certificate service is temporarily unavailable") from None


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

    if getattr(request.state, "unsupported_group_scope", False):
        raise HTTPException(status_code=501, detail="Chức năng AI chưa hỗ trợ không gian nhóm.")
    if request.url.path not in ("/skills", "/health") or request.query_params.get("probe"):
        REQUEST_LIMITS.admit(uid)
    request.state.firebase_user = {**claims, "uid": uid}
    return request.state.firebase_user
