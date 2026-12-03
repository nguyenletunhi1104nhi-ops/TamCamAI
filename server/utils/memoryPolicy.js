const SUPPORTED_TYPES = new Set([
  "profile",
  "preference",
  "routine",
  "goal",
  "constraint",
  "fact",
]);

const SUPPORTED_SOURCES = new Set([
  "user_explicit",
  "user_confirmed",
  "system_inferred",
  "imported_profile",
]);

const SECRET_PATTERNS = [
  /\b(api[_-]?key|secret|password|mat khau|mật khẩu|token|private[_-]?key)\b/i,
  /\b(gsk_|AIza|sk-|ghp_|xoxb-|firebase_service_account)\S+/i,
];

const EPHEMERAL_PATTERNS = [
  /^(hi|hello|alo|ok|oke|ừ|uh|vâng|có|không|thanks|cảm ơn)$/i,
  /\b(hôm nay|ngày mai|tuần này|lát nữa|bây giờ|vừa rồi)\b/i,
];

export function normalizeMemoryText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^\w\s:.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildMemoryId(type, key) {
  const safeType = normalizeMemoryText(type).replace(/[^\w.-]/g, "-") || "fact";
  const safeKey = normalizeMemoryText(key).replace(/[^\w.-]/g, "-") || "general";
  return `${safeType}.${safeKey}`.slice(0, 140);
}

export function hasSecretLikeContent(candidate) {
  const text = [
    candidate?.key,
    candidate?.summary,
    JSON.stringify(candidate?.value || {}),
  ].join(" ");

  return SECRET_PATTERNS.some((pattern) => pattern.test(text));
}

export function isEphemeralMemory(candidate) {
  const text = normalizeMemoryText(
    `${candidate?.summary || ""} ${JSON.stringify(candidate?.value || {})}`
  );

  if (!text || text.length < 8) return true;

  return EPHEMERAL_PATTERNS.some((pattern) => pattern.test(text));
}

export function validateMemoryCandidate(candidate = {}) {
  const type = String(candidate.type || "").trim();
  const source = String(candidate.source || "").trim();
  const confidence = Number(candidate.confidence || 0);
  const key = String(candidate.key || "").trim();
  const summary = String(candidate.summary || "").trim();

  if (!SUPPORTED_TYPES.has(type)) {
    return { ok: false, reason: "unsupported-type" };
  }

  if (!SUPPORTED_SOURCES.has(source)) {
    return { ok: false, reason: "unsupported-source" };
  }

  if (!key || !summary) {
    return { ok: false, reason: "missing-key-or-summary" };
  }

  if (hasSecretLikeContent(candidate)) {
    return { ok: false, reason: "secret-like-content" };
  }

  if (isEphemeralMemory(candidate)) {
    return { ok: false, reason: "ephemeral" };
  }

  const threshold = source === "system_inferred" ? 0.75 : 0.8;
  if (!Number.isFinite(confidence) || confidence < threshold) {
    return { ok: false, reason: "low-confidence" };
  }

  return { ok: true };
}

export function normalizeMemoryCandidate(candidate = {}) {
  const type = String(candidate.type || "fact").trim();
  const key = String(candidate.key || "general").trim();
  const source = String(candidate.source || "user_explicit").trim();
  const confidence = Math.max(0, Math.min(Number(candidate.confidence || 0), 1));
  const status = candidate.status === "inactive" ? "inactive" : "active";

  return {
    type,
    key,
    canonicalKey: buildMemoryId(type, key),
    value: candidate.value && typeof candidate.value === "object" ? candidate.value : {},
    summary: String(candidate.summary || "").trim().slice(0, 500),
    source,
    confidence,
    status,
    importance: Math.max(1, Math.min(Number(candidate.importance || 3), 5)),
    expiresAt: candidate.expiresAt || null,
  };
}

export function policyCheckMemoryCandidate(candidate = {}) {
  const normalized = normalizeMemoryCandidate(candidate);
  const validation = validateMemoryCandidate(normalized);

  return {
    ok: validation.ok,
    reason: validation.reason || "",
    memory: normalized,
  };
}

export function isExpiredMemory(memory, now = new Date()) {
  if (!memory?.expiresAt) return false;

  const raw = memory.expiresAt;
  const expiresAt = raw?.toDate?.() || new Date(raw);

  return Number.isFinite(expiresAt.getTime()) && expiresAt.getTime() <= now.getTime();
}

export function shouldOverrideExistingMemory(existing = {}, incoming = {}) {
  const sourceRank = {
    imported_profile: 1,
    system_inferred: 2,
    user_confirmed: 3,
    user_explicit: 4,
  };
  const existingRank = sourceRank[existing.source] || 0;
  const incomingRank = sourceRank[incoming.source] || 0;

  if (incomingRank > existingRank) return true;
  if (incomingRank === existingRank && incoming.confidence >= (existing.confidence || 0)) {
    return true;
  }

  return false;
}
