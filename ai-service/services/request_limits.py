"""Bounded, process-local admission controls. No prompts or credentials retained."""
from collections import deque
from contextlib import contextmanager
from threading import Lock
from time import monotonic
from fastapi import HTTPException
from starlette.responses import JSONResponse


class RequestLimits:
    def __init__(self, limit=120, window=60, capacity=10000, clock=monotonic):
        self.limit, self.window, self.capacity, self.clock = limit, window, capacity, clock
        self.windows, self.active, self.lock = {}, set(), Lock()

    def admit(self, uid):
        now = self.clock()
        with self.lock:
            for key in list(self.windows):
                queue = self.windows[key]
                while queue and queue[0] <= now - self.window:
                    queue.popleft()
                if not queue:
                    del self.windows[key]
            queue = self.windows.get(uid)
            if queue is None:
                if len(self.windows) >= self.capacity:
                    raise HTTPException(503, "Dịch vụ đang bận. Hãy thử lại sau.")
                queue = self.windows[uid] = deque()
            if len(queue) >= self.limit:
                wait = max(1, int(queue[0] + self.window - now) + 1)
                raise HTTPException(429, "Bạn gửi yêu cầu quá nhanh. Hãy thử lại sau.", headers={"Retry-After": str(wait)})
            queue.append(now)

    @contextmanager
    def single_request(self, uid, request_id):
        key = (uid, request_id)
        with self.lock:
            if key in self.active:
                raise HTTPException(409, "Yêu cầu này đang được xử lý.")
            if len(self.active) >= self.capacity:
                raise HTTPException(503, "Dịch vụ đang bận. Hãy thử lại sau.")
            self.active.add(key)
        try:
            yield
        finally:
            with self.lock:
                self.active.discard(key)


REQUEST_LIMITS = RequestLimits()


class BodySizeLimit:
    """Check actual bytes too, including chunked requests without Content-Length."""
    def __init__(self, app, max_bytes=1024 * 1024):
        self.app, self.max_bytes = app, max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("method") not in ("POST", "PUT", "PATCH"):
            return await self.app(scope, receive, send)
        chunks, total = [], 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            total += len(message.get("body", b""))
            if total > self.max_bytes:
                return await JSONResponse({"detail": "Nội dung yêu cầu quá lớn."}, status_code=413)(scope, receive, send)
            chunks.append(message)
            if not message.get("more_body", False):
                break
        async def bounded_receive():
            return chunks.pop(0) if chunks else await receive()
        await self.app(scope, bounded_receive, send)
