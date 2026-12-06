// Process-local, authenticated UID only. Never trust X-Forwarded-For or body.userId.
export function createRequestLimiter({ limit = 120, windowMs = 60000, capacity = 10000, now = Date.now } = {}) {
  const windows = new Map();
  return (req, res, next) => {
    if (!req.authUser?.uid) return res.status(401).json({ success: false, message: "Bạn cần đăng nhập." });
    const time = now();
    for (const [uid, queue] of windows) {
      while (queue.length && queue[0] <= time - windowMs) queue.shift();
      if (!queue.length) windows.delete(uid);
    }
    const uid = req.authUser.uid;
    let queue = windows.get(uid);
    if (!queue) {
      if (windows.size >= capacity) return res.status(503).json({ success: false, message: "Dịch vụ đang bận. Hãy thử lại sau." });
      windows.set(uid, queue = []);
    }
    if (queue.length >= limit) {
      res.set("Retry-After", String(Math.max(1, Math.ceil((queue[0] + windowMs - time) / 1000))));
      return res.status(429).json({ success: false, message: "Bạn gửi yêu cầu quá nhanh. Hãy thử lại sau." });
    }
    queue.push(time);
    next();
  };
}
