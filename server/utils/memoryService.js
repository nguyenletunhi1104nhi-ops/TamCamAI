import { readBoundedQuery } from "./boundedFirestoreRead.js";
import {
  buildMemoryId,
  isExpiredMemory,
  policyCheckMemoryCandidate,
  shouldOverrideExistingMemory,
} from "./memoryPolicy.js";

function toDateMillis(value) {
  if (!value) return 0;
  const date = value?.toDate?.() || new Date(value);
  const millis = date.getTime();
  return Number.isFinite(millis) ? millis : 0;
}

function cleanMemoryForClient(memory = {}) {
  return {
    id: memory.id || memory.canonicalKey || "",
    type: memory.type || "fact",
    key: memory.key || "",
    canonicalKey: memory.canonicalKey || buildMemoryId(memory.type, memory.key),
    value: memory.value || {},
    summary: memory.summary || "",
    source: memory.source || "",
    confidence: Number(memory.confidence || 0),
    status: memory.status || "active",
    importance: Number(memory.importance || 3),
    createdAt: memory.createdAt || null,
    updatedAt: memory.updatedAt || null,
    lastUsedAt: memory.lastUsedAt || null,
    expiresAt: memory.expiresAt || null,
  };
}

export function createMemoryService({ db, FieldValue, now = () => new Date() }) {
  const serverTimestamp = () => FieldValue.serverTimestamp();

  function collectionRef(userId) {
    return db.collection("users").doc(userId).collection("memories");
  }

  async function listMemories(userId, options = {}) {
    const memories = await readBoundedQuery(collectionRef(userId), { maxDocuments: 500, maxBytes: 2 * 1024 * 1024 });
    const current = options.now || now();

    return memories
      .filter((memory) => memory.status !== "inactive")
      .filter((memory) => !isExpiredMemory(memory, current))
      .sort((first, second) => {
        const importanceDelta = Number(second.importance || 0) - Number(first.importance || 0);
        if (importanceDelta) return importanceDelta;
        return toDateMillis(second.updatedAt) - toDateMillis(first.updatedAt);
      })
      .map(cleanMemoryForClient);
  }

  async function upsertCandidate(userId, candidate) {
    const policy = policyCheckMemoryCandidate(candidate);

    if (!policy.ok) {
      return {
        ok: false,
        status: "skipped",
        reason: policy.reason,
        memory: policy.memory,
      };
    }

    const incoming = policy.memory;
    const ref = collectionRef(userId).doc(incoming.canonicalKey);
    const snapshot = await ref.get();
    const existing = snapshot.exists ? { id: snapshot.id, ...snapshot.data() } : null;

    if (existing && !shouldOverrideExistingMemory(existing, incoming)) {
      await ref.set(
        {
          lastSeenAt: serverTimestamp(),
          seenCount: FieldValue.increment(1),
        },
        { merge: true }
      );

      return {
        ok: true,
        status: "kept_existing",
        memory: cleanMemoryForClient(existing),
      };
    }

    const payload = {
      ...incoming,
      userId,
      updatedAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
      seenCount: FieldValue.increment(1),
    };

    if (!existing) {
      payload.createdAt = serverTimestamp();
      payload.usageCount = 0;
    }

    await ref.set(payload, { merge: true });
    const saved = await ref.get();

    return {
      ok: true,
      status: existing ? "updated" : "created",
      memory: cleanMemoryForClient({
        id: ref.id,
        ...saved.data(),
      }),
    };
  }

  async function saveMemory(userId, rawMemory) {
    return upsertCandidate(userId, {
      ...rawMemory,
      source: rawMemory.source || "user_explicit",
      confidence: rawMemory.confidence || 0.9,
    });
  }

  async function updateMemory(userId, memoryId, patch = {}) {
    const ref = collectionRef(userId).doc(memoryId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return { ok: false, status: "not_found" };
    }

    const existing = {
      id: snapshot.id,
      ...snapshot.data(),
    };
    const next = {
      ...existing,
      ...patch,
      canonicalKey: existing.canonicalKey || memoryId,
      updatedAt: serverTimestamp(),
    };
    const policy = policyCheckMemoryCandidate(next);

    if (!policy.ok && patch.status !== "inactive") {
      return {
        ok: false,
        status: "rejected",
        reason: policy.reason,
      };
    }

    await ref.set(
      {
        ...patch,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const saved = await ref.get();
    return {
      ok: true,
      status: "updated",
      memory: cleanMemoryForClient({
        id: saved.id,
        ...saved.data(),
      }),
    };
  }

  async function forgetMemory(userId, { memoryId = "", keyHint = "", typeHint = "" } = {}) {
    const memories = await listMemories(userId);
    const target = memoryId
      ? memories.find((memory) => memory.id === memoryId)
      : memories.find((memory) => {
          const keyMatches = !keyHint || memory.key === keyHint || memory.canonicalKey.includes(keyHint);
          const typeMatches = !typeHint || memory.type === typeHint;
          return keyMatches && typeMatches;
        });

    if (!target) {
      return { ok: false, status: "not_found" };
    }

    await collectionRef(userId).doc(target.id).set(
      {
        status: "inactive",
        deletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return {
      ok: true,
      status: "deleted",
      memory: target,
    };
  }

  return {
    listMemories,
    saveMemory,
    upsertCandidate,
    updateMemory,
    forgetMemory,
  };
}
