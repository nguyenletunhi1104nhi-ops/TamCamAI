"""Mark unsupported group requests before Pydantic drops unknown fields."""
import json
from urllib.parse import parse_qs
from starlette.responses import JSONResponse


def has_group_scope(value, depth=0):
    if not isinstance(value, (dict, list)):
        return False
    if depth > 24:
        return True
    if isinstance(value, list):
        return any(has_group_scope(item, depth + 1) for item in value)
    for key, item in value.items():
        if key in ("workspaceId", "groupId", "activeWorkspaceId") and item is not None and item != "" and item != "personal":
            return True
        if key == "scope" and (item == "group" or isinstance(item, dict) and item.get("type") == "group"):
            return True
        if key == "resourcePath" and isinstance(item, str) and item.startswith("workspaces/"):
            return True
        if has_group_scope(item, depth + 1):
            return True
    return False


class WorkspaceBoundary:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        query = {key: items[-1] for key, items in parse_qs(scope.get("query_string", b"").decode("utf-8", errors="replace")).items()}
        unsupported = bool(headers.get(b"x-tamcam-workspace-id")) or has_group_scope(query)
        if b"application/json" in headers.get(b"content-type", b""):
            chunks, size = [], 0
            while True:
                event = await receive()
                if event["type"] == "http.disconnect":
                    return
                chunk = event.get("body", b"")
                size += len(chunk)
                if size > 262144:
                    return await JSONResponse({"detail": "Request too large"}, status_code=413)(scope, receive, send)
                chunks.append(chunk)
                if not event.get("more_body"):
                    break
            body = b"".join(chunks)
            try:
                unsupported = unsupported or has_group_scope(json.loads(body))
            except (ValueError, RecursionError):
                pass  # Existing request parsing rejects invalid JSON.
            delivered = False

            async def replay():
                nonlocal delivered
                if not delivered:
                    delivered = True
                    return {"type": "http.request", "body": body, "more_body": False}
                return await receive()
            downstream = replay
        else:
            downstream = receive
        scope.setdefault("state", {})["unsupported_group_scope"] = unsupported
        await self.app(scope, downstream, send)
