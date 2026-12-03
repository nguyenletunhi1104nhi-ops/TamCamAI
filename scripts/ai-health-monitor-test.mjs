import assert from "node:assert/strict";
import { startAiHealthMonitor } from "../src/services/aiHealthMonitor.js";

const values = new Map([["tamcam-ai-cloud-health-v2", JSON.stringify({ ok: false, checkedAt: Date.now() })]]);
const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
const events = new EventTarget();
const timers = new Map();
const statuses = [];
let timerId = 0, calls = 0, options, result;
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const config = {
  baseUrl: "https://ai.example", user: { uid: "alice", getIdToken: async () => "synthetic-token" },
  onStatus: (value) => statuses.push(value), storage, events,
  schedule: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, delay }); return id; },
  cancel: (id) => timers.delete(id),
  request: async (_url, input) => { calls++; options = input; return result(); },
};
result = () => { throw Object.assign(new Error("Request timed out"), { code: "REQUEST_TIMEOUT" }); };
let monitor = startAiHealthMonitor(config);
await flush();
assert.equal(calls, 1, "a cached v2 failure must not prevent a fresh probe");
assert.equal(options.timeoutMs, 60000, "cold starts need a bounded readiness timeout longer than five seconds");
assert.equal(options.headers.Authorization, "Bearer synthetic-token");
assert.equal(statuses.at(-1).ok, false);
assert.equal(timers.values().next().value.delay, 15000);
assert.ok(![...values.keys()].some((key) => key.includes("v3")), "failed probes are not cached");
result = () => ({ data: { ai: { ok: true, provider: "groq", model: "test", probe: "completed" } } });
const retry = timers.values().next().value.callback;
retry();
await flush();
assert.equal(calls, 2);
assert.equal(statuses.at(-1).ok, true, "automatic retry clears the failure after recovery");
assert.equal(timers.values().next().value.delay, 300000);
events.dispatchEvent(new Event("focus"));
await flush();
assert.equal(calls, 2, "fresh successful probes can be reused on focus");
monitor.retry();
await flush();
assert.equal(calls, 3, "manual retry bypasses the healthy cache");
monitor.stop();
assert.equal(timers.size, 0);
events.dispatchEvent(new Event("online"));
await flush();
assert.equal(calls, 3, "unmounted monitors remove listeners");

let resolve;
result = () => new Promise((done) => { resolve = done; });
monitor = startAiHealthMonitor({ ...config, user: { uid: "bob", getIdToken: async () => "other-token" } });
await flush();
assert.equal(calls, 4, "health caches are scoped to the authenticated account");
monitor.retry();
await flush();
assert.equal(calls, 4, "overlapping probes are not started");
const before = statuses.length;
monitor.stop();
assert.equal(options.signal.aborted, true);
resolve({ data: { ai: { ok: true } } });
await flush();
assert.equal(statuses.length, before, "late responses after logout/unmount are ignored");
assert.equal(timers.size, 0);
console.log("PASS AI health: stale failure recovery, authenticated cold-start probe, periodic/manual retry, cache isolation and cleanup");
