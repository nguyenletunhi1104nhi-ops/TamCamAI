import { observeDatabaseRead } from "./operationalMetrics.js";
import {
  cosineSimilarity,
  SEMANTIC_RETRIEVAL_VERSION,
  validateAndNormalizeVector,
} from "./embeddingProvider.js";
import { getAdminFieldValue, getAdminFirestore } from "./serverFirebase.js";

const VECTOR_COLLECTION = "documentVectors";
const DEFAULT_SEARCH_LIMIT = 500;
const DEFAULT_VECTOR_BACKEND = "firestore-native";

function nowIso() {
  return new Date().toISOString();
}

function sanitizeVectorRecord({ userId, documentId, chunk, documentMetadata = {}, indexVersion = "" }) {
  return {
    userId,
    documentId,
    chunkId: chunk.id,
    chunkIndex: chunk.chunkIndex ?? 0,
    fileName: chunk.source || documentMetadata.fileName || "",
    documentType: chunk.documentType || documentMetadata.documentType || "",
    heading: chunk.heading || chunk.sectionTitle || "",
    page: chunk.page || null,
    lineStart: chunk.lineStart || null,
    text: String(chunk.text || "").slice(0, 2600),
    tokenCount: chunk.tokenCount || 0,
    embedding: validateAndNormalizeVector(
      Array.isArray(chunk.embedding) ? chunk.embedding : [],
      chunk.embeddingDimensions || chunk.embedding?.length || 0
    ),
    embeddingProvider: chunk.embeddingProvider || "",
    embeddingModel: chunk.embeddingModel || "",
    embeddingVersion: chunk.embeddingVersion || "",
    embeddingDimensions: chunk.embeddingDimensions || chunk.embedding?.length || null,
    sourceHash: documentMetadata.sourceHash || "",
    indexVersion,
    updatedAt: nowIso(),
  };
}

function sanitizeNativeVectorRecord(input) {
  const record = sanitizeVectorRecord(input);
  const vector = record.embedding;
  const FieldValue = getAdminFieldValue();

  return {
    ...record,
    embedding: FieldValue.vector(vector),
  };
}

function cosineDistanceToScore(distance) {
  const value = Number(distance);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, 1 - value));
}

function vectorDocId(documentId, chunkId) {
  return `${documentId}_${String(chunkId || "").replace(/[^a-zA-Z0-9_-]/g, "_")}`.slice(0, 1400);
}

export class MemoryVectorStore {
  constructor() {
    this.records = new Map();
  }

  isConfigured() {
    return true;
  }

  getIndexVersion() {
    return `${SEMANTIC_RETRIEVAL_VERSION}:memory`;
  }

  getSearchMode() {
    return "in_memory_exact";
  }

  async upsertChunks({ userId, documentId, chunks = [], documentMetadata = {} } = {}) {
    const indexVersion = this.getIndexVersion();
    for (const chunk of chunks) {
      const record = sanitizeVectorRecord({
        userId,
        documentId,
        chunk,
        documentMetadata,
        indexVersion,
      });
      this.records.set(vectorDocId(documentId, chunk.id), record);
    }

    return {
      ok: true,
      indexedCount: chunks.length,
      indexVersion,
    };
  }

  async search({ userId, documentIds = [], queryVector = [], topK = 6 } = {}) {
    const allowedDocumentIds = new Set((documentIds || []).filter(Boolean));
    const candidates = [...this.records.values()].filter((record) => {
      if (record.userId !== userId) return false;
      if (allowedDocumentIds.size && !allowedDocumentIds.has(record.documentId)) return false;
      return Array.isArray(record.embedding) && record.embedding.length > 0;
    });

    return candidates
      .map((record) => ({
        ...record,
        semanticScore: cosineSimilarity(queryVector, record.embedding),
      }))
      .sort((first, second) => second.semanticScore - first.semanticScore)
      .slice(0, Math.max(1, Number(topK) || 6));
  }

  async deleteDocument({ userId, documentId } = {}) {
    for (const [id, record] of this.records.entries()) {
      if (record.userId === userId && record.documentId === documentId) {
        this.records.delete(id);
      }
    }
  }

  async deleteUserDocuments({ userId } = {}) {
    for (const [id, record] of this.records.entries()) {
      if (record.userId === userId) {
        this.records.delete(id);
      }
    }
  }
}

class FirestoreScanVectorStore {
  constructor({ db = null, searchLimit = DEFAULT_SEARCH_LIMIT } = {}) {
    this.db = db;
    this.searchLimit = Number(searchLimit) || DEFAULT_SEARCH_LIMIT;
  }

  isConfigured() {
    return Boolean(this.db);
  }

  getIndexVersion() {
    return `${SEMANTIC_RETRIEVAL_VERSION}:firestore-scan`;
  }

  getSearchMode() {
    return "firestore_metadata_filter_node_scan";
  }

  async upsertChunks({ userId, documentId, chunks = [], documentMetadata = {} } = {}) {
    if (!this.db) {
      throw new Error("Firestore vector store is not configured.");
    }

    const batch = this.db.batch();
    const collection = this.db.collection(VECTOR_COLLECTION);
    const indexVersion = this.getIndexVersion();

    chunks.forEach((chunk) => {
      const record = sanitizeVectorRecord({
        userId,
        documentId,
        chunk,
        documentMetadata,
        indexVersion,
      });
      batch.set(collection.doc(vectorDocId(documentId, chunk.id)), record, { merge: true });
    });

    await batch.commit();

    return {
      ok: true,
      indexedCount: chunks.length,
      indexVersion,
    };
  }

  async search({ userId, documentIds = [], queryVector = [], topK = 6 } = {}) {
    if (!this.db) {
      throw new Error("Firestore vector store is not configured.");
    }

    const allowedDocumentIds = (documentIds || []).filter(Boolean).slice(0, 10);
    let query = this.db.collection(VECTOR_COLLECTION).where("userId", "==", userId);

    if (allowedDocumentIds.length > 0) {
      query = query.where("documentId", "in", allowedDocumentIds);
    }

    const snapshot = await observeDatabaseRead(() => query.limit(this.searchLimit).get());
    const candidates = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((record) => Array.isArray(record.embedding) && record.embedding.length > 0);

    return candidates
      .map((record) => ({
        ...record,
        semanticScore: cosineSimilarity(queryVector, record.embedding),
      }))
      .sort((first, second) => second.semanticScore - first.semanticScore)
      .slice(0, Math.max(1, Number(topK) || 6));
  }

  async deleteDocument({ userId, documentId } = {}) {
    if (!this.db) return;

    const snapshot = await this.db
      .collection(VECTOR_COLLECTION)
      .where("userId", "==", userId)
      .where("documentId", "==", documentId)
      .limit(500)
      .get();
    const batch = this.db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  async deleteUserDocuments({ userId } = {}) {
    if (!this.db) return;

    const snapshot = await this.db
      .collection(VECTOR_COLLECTION)
      .where("userId", "==", userId)
      .limit(500)
      .get();
    const batch = this.db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

class FirestoreNativeVectorStore {
  constructor({ db = null, distanceMeasure = "COSINE", distanceThreshold = null } = {}) {
    this.db = db;
    this.distanceMeasure = distanceMeasure;
    this.distanceThreshold =
      distanceThreshold === null || distanceThreshold === undefined || distanceThreshold === ""
        ? null
        : Number(distanceThreshold);
  }

  isConfigured() {
    return Boolean(this.db?.collection?.(VECTOR_COLLECTION)?.findNearest);
  }

  getIndexVersion() {
    return `${SEMANTIC_RETRIEVAL_VERSION}:firestore-native`;
  }

  getSearchMode() {
    return "firestore_native_vector";
  }

  async upsertChunks({ userId, documentId, chunks = [], documentMetadata = {} } = {}) {
    if (!this.db) {
      throw new Error("Firestore native vector store is not configured.");
    }

    const batch = this.db.batch();
    const collection = this.db.collection(VECTOR_COLLECTION);
    const indexVersion = this.getIndexVersion();

    chunks.forEach((chunk) => {
      const record = sanitizeNativeVectorRecord({
        userId,
        documentId,
        chunk,
        documentMetadata,
        indexVersion,
      });
      batch.set(collection.doc(vectorDocId(documentId, chunk.id)), record, { merge: true });
    });

    await batch.commit();

    return {
      ok: true,
      indexedCount: chunks.length,
      indexVersion,
      searchMode: this.getSearchMode(),
    };
  }

  async search({ userId, documentIds = [], queryVector = [], topK = 6 } = {}) {
    if (!this.isConfigured()) {
      throw new Error("Firestore native vector search is not available in this runtime.");
    }

    const allowedDocumentIds = (documentIds || []).filter(Boolean).slice(0, 10);
    let query = this.db.collection(VECTOR_COLLECTION).where("userId", "==", userId);

    if (allowedDocumentIds.length > 0) {
      query = query.where("documentId", "in", allowedDocumentIds);
    }

    const options = {
      vectorField: "embedding",
      queryVector,
      limit: Math.max(1, Math.min(1000, Number(topK) || 6)),
      distanceMeasure: this.distanceMeasure,
      distanceResultField: "vectorDistance",
    };

    if (Number.isFinite(this.distanceThreshold)) {
      options.distanceThreshold = this.distanceThreshold;
    }

    const snapshot = await observeDatabaseRead(() => query.findNearest(options).get());

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      const distance = data.vectorDistance;
      const record = { ...data };
      delete record.embedding;

      return {
        id: doc.id,
        ...record,
        semanticScore: cosineDistanceToScore(distance),
        vectorDistance: Number.isFinite(Number(distance)) ? Number(distance) : null,
      };
    });
  }

  async deleteDocument({ userId, documentId } = {}) {
    if (!this.db) return;

    const snapshot = await this.db
      .collection(VECTOR_COLLECTION)
      .where("userId", "==", userId)
      .where("documentId", "==", documentId)
      .limit(500)
      .get();
    const batch = this.db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  async deleteUserDocuments({ userId } = {}) {
    if (!this.db) return;

    const snapshot = await this.db
      .collection(VECTOR_COLLECTION)
      .where("userId", "==", userId)
      .limit(500)
      .get();
    const batch = this.db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

export function createVectorStore({ db = null, env = process.env } = {}) {
  const resolvedDb = db || getAdminFirestore();
  const backend = String(env.RAG_VECTOR_STORE || DEFAULT_VECTOR_BACKEND).toLowerCase().trim();

  if (backend === "firestore-scan" || backend === "firestore") {
    return new FirestoreScanVectorStore({
      db: resolvedDb,
      searchLimit: env.RAG_VECTOR_SEARCH_LIMIT || DEFAULT_SEARCH_LIMIT,
    });
  }

  if (backend === "memory") {
    return new MemoryVectorStore();
  }

  return new FirestoreNativeVectorStore({
    db: resolvedDb,
    distanceMeasure: env.RAG_VECTOR_DISTANCE_MEASURE || "COSINE",
    distanceThreshold: env.RAG_VECTOR_DISTANCE_THRESHOLD,
  });
}

export function getVectorStoreStatus(vectorStore = createVectorStore()) {
  return {
    provider: vectorStore instanceof MemoryVectorStore ? "memory" : "firestore",
    configured: vectorStore.isConfigured(),
    indexVersion: vectorStore.getIndexVersion(),
    searchMode: vectorStore.getSearchMode?.() || "unknown",
    productionIndex:
      vectorStore.getSearchMode?.() === "firestore_native_vector",
  };
}
