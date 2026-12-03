import { apiRequest } from "./apiClient.js";

export function startAiHealthMonitor({
  baseUrl, user, onStatus, request = apiRequest,
  storage = globalThis.sessionStorage, events = globalThis.window,
  schedule = setTimeout, cancel = clearTimeout, now = Date.now,
  healthyTtlMs = 300000, retryMs = 15000,
}) {
  if (!user) { onStatus(null); return { stop() {}, retry() {} }; }
  const key = `tamcam-ai-health-v3:${baseUrl}:${user.uid}`;
  let stopped = false, pending = false, timer, controller;
  function cached() {
    try {
      const value = JSON.parse(storage?.getItem(key) || "null");
      return value?.ok === true && value.checkedAt <= now() && now() - value.checkedAt < healthyTtlMs ? value : null;
    } catch { return null; }
  }
  function later(delay) {
    cancel(timer);
    if (!stopped) timer = schedule(() => run(), delay);
  }
  async function run(force = false) {
    if (stopped || pending) return;
    cancel(timer);
    const previous = !force && cached();
    if (previous) {
      onStatus(previous);
      later(Math.max(1000, healthyTtlMs - (now() - previous.checkedAt)));
      return;
    }
    pending = true;
    controller = new AbortController();
    onStatus({ ok: null, phase: "checking" });
    try {
      const token = await user.getIdToken();
      if (stopped) return;
      const { data } = await request(`${baseUrl.replace(/\/+$/, "")}/health?probe=ai`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
        timeoutMs: 60000, signal: controller.signal, source: "chat-ai-health",
      });
      if (stopped) return;
      const ai = data?.ai || data?.gemini || {};
      const status = { ok: ai.ok === true, phase: ai.ok === true ? "ready" : "unavailable",
        provider: ai.provider || data?.provider || "unknown", model: ai.model || "unknown",
        errorKind: ai.errorKind || "", message: ai.message || "", checkedAt: now() };
      if (status.ok) {
        try { storage?.setItem(key, JSON.stringify(status)); } catch { /* Optional cache. */ }
      } else {
        try { storage?.removeItem(key); } catch { /* Optional cache. */ }
      }
      onStatus(status);
      later(status.ok ? healthyTtlMs : retryMs);
    } catch (error) {
      if (stopped) return;
      try { storage?.removeItem(key); } catch { /* Optional cache. */ }
      onStatus({ ok: false, phase: "unavailable", errorKind: error.code || error.errorKind || "network", message: error.message });
      later(retryMs);
    } finally { pending = false; }
  }
  const onOnline = () => run(true);
  const onFocus = () => run();
  events?.addEventListener("online", onOnline);
  events?.addEventListener("focus", onFocus);
  run();
  return {
    retry: () => run(true),
    stop() {
      stopped = true;
      cancel(timer);
      controller?.abort();
      events?.removeEventListener("online", onOnline);
      events?.removeEventListener("focus", onFocus);
    },
  };
}
