"""Optional staging-only diagnostics: method/path and stack frames, never payloads."""
import faulthandler
import sys
import os
import socket
from pathlib import Path
import uvicorn

if os.getenv("PHASE12_IPV4_ONLY") == "1":
    # Explicit test-host workaround for unreachable IPv6 routes. TLS and token
    # verification remain enabled; never applied to the Production entrypoint.
    original_getaddrinfo = socket.getaddrinfo
    def ipv4_getaddrinfo(host, port, family=0, *args, **kwargs):
        return original_getaddrinfo(host, port, socket.AF_INET if family == socket.AF_UNSPEC else family, *args, **kwargs)
    socket.getaddrinfo = ipv4_getaddrinfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ai-service"))
from app import app  # noqa: E402


async def observed(scope, receive, send):
    if scope["type"] == "http":
        print("P12HTTP", scope["method"], scope["path"], flush=True)
    await app(scope, receive, send)


if __name__ == "__main__":
    if os.getenv("PHASE12_DIAGNOSE") == "1":
        faulthandler.dump_traceback_later(25, repeat=True)
    uvicorn.run(observed, host="127.0.0.1", port=int(sys.argv[1]))
