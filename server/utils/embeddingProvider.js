import crypto from "crypto";
import { recordEmbeddingAttempt, recordEmbeddingUsage } from "./operationalMetrics.js";

export const LEGACY_HASH_EMBEDDING_MODEL = "tamcam-hash-ngram-multilingual-v1";
export const LEGACY_HASH_EMBEDDING_VERSION = "legacy-hash-ngram-v1";
export const SEMANTIC_RETRIEVAL_VERSION = "p3.2-real-semantic-v1";

const DEFAULT_HASH_DIMENSIONS = 64;
const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_BATCH_SIZE = 16;

export function normalizeEmbeddingText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9@\s:/._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeForHashEmbedding(text) {
  const tokens = normalizeEmbeddingText(text)
    .split(/\s+/)
    .filter((token) => token.length >= 2);
  const ngrams = [];

  tokens.forEach((token) => {
    ngrams.push(token);
    if (token.length >= 5) {
      for (let index = 0; index <= token.length - 3; index += 1) {
        ngrams.push(token.slice(index, index + 3));
      }
    }
  });

  return ngrams;
}

function hashTokenToIndex(token, size) {
  const hash = crypto.createHash("md5").update(token).digest();
  return hash.readUInt32BE(0) % size;
}

export function embedTextWithHash(text, options = {}) {
  const size = options.size || DEFAULT_HASH_DIMENSIONS;
  const vector = Array.from({ length: size }, () => 0);
  const tokens = tokenizeForHashEmbedding(text);

  tokens.forEach((token) => {
    vector[hashTokenToIndex(token, size)] += 1;
  });

  const magnitude = Math.sqrt(vector.reduce((total, value) => total + value * value, 0)) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(6)));
}

export function cosineSimilarity(firstVector = [], secondVector = []) {
  const length = Math.min(firstVector.length, secondVector.length);
  if (!length) return 0;

  let dot = 0;
  let firstMagnitude = 0;
  let secondMagnitude = 0;

  for (let index = 0; index < length; index += 1) {
    const firstValue = Number(firstVector[index] || 0);
    const secondValue = Number(secondVector[index] || 0);
    dot += firstValue * secondValue;
    firstMagnitude += firstValue ** 2;
    secondMagnitude += secondValue ** 2;
  }

  const denominator = Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude);
  return denominator ? dot / denominator : 0;
}

function chunkArray(items, batchSize) {
  const chunks = [];
  for (let index = 0; index < items.length; index += batchSize) {
    chunks.push(items.slice(index, index + batchSize));
  }
  return chunks;
}

export function validateAndNormalizeVector(vector, expectedDimensions = 0) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error("Embedding provider returned an empty vector.");
  }

  const normalized = vector.map((value) => Number(value));
  if (normalized.some((value) => !Number.isFinite(value))) {
    throw new Error("Embedding provider returned an invalid numeric vector.");
  }

  if (expectedDimensions && normalized.length !== expectedDimensions) {
    throw new Error(
      `Embedding dimension mismatch: expected ${expectedDimensions}, got ${normalized.length}.`
    );
  }

  const magnitude =
    Math.sqrt(normalized.reduce((total, value) => total + value * value, 0)) || 1;

  return normalized.map((value) => Number((value / magnitude).toFixed(8)));
}

function isTransientEmbeddingError(error) {
  const status = Number(error?.status || 0);
  return status === 429 || status >= 500 || /timeout|network|fetch/i.test(error?.message || "");
}

async function withRetry(operation, { maxRetries = 2 } = {}) {
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;
      if (!isTransientEmbeddingError(error) || attempt >= maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }

  throw lastError;
}

class HashEmbeddingProvider {
  async embedText(text) {
    return embedTextWithHash(text);
  }

  async embedBatch(texts = []) {
    return texts.map((text) => embedTextWithHash(text));
  }

  getProviderName() {
    return "local-hash";
  }

  getModelName() {
    return LEGACY_HASH_EMBEDDING_MODEL;
  }

  getDimensions() {
    return DEFAULT_HASH_DIMENSIONS;
  }

  getVersion() {
    return LEGACY_HASH_EMBEDDING_VERSION;
  }

  isSemantic() {
    return false;
  }

  getMode() {
    return "degraded_lexical";
  }

  getConfigurationState() {
    return "configured";
  }
}

class OpenAICompatibleEmbeddingProvider {
  constructor({
    apiKey,
    baseUrl,
    model,
    dimensions = 0,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    batchSize = DEFAULT_BATCH_SIZE,
  }) {
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl || "").replace(/\/+$/, "");
    this.model = model;
    this.dimensions = Number(dimensions) || 0;
    this.timeoutMs = Number(timeoutMs) || DEFAULT_TIMEOUT_MS;
    this.batchSize = Number(batchSize) || DEFAULT_BATCH_SIZE;
    this.configurationState =
      this.apiKey && this.baseUrl && this.model ? "configured" : "misconfigured";
  }

  async requestEmbeddings(texts = []) {
    if (!this.apiKey || !this.baseUrl || !this.model) {
      const error = new Error("Semantic embedding provider is not configured.");
      error.status = 0;
      throw error;
    }

    return withRetry(async () => {
      recordEmbeddingAttempt();
      const response = await fetch(`${this.baseUrl}/embeddings`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          input: texts,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error = new Error(
          data?.error?.message || data?.message || `Embedding request failed: ${response.status}`
        );
        error.status = response.status;
        throw error;
      }

      recordEmbeddingUsage(data.usage);

      const vectors = (data?.data || [])
        .sort((first, second) => Number(first.index || 0) - Number(second.index || 0))
        .map((item) => validateAndNormalizeVector(item.embedding, this.dimensions));

      if (vectors.length !== texts.length) {
        throw new Error(`Embedding count mismatch: expected ${texts.length}, got ${vectors.length}.`);
      }

      return vectors;
    });
  }

  async embedText(text) {
    const [vector] = await this.embedBatch([text]);
    return vector;
  }

  async embedBatch(texts = []) {
    const batches = chunkArray(
      texts.map((text) => String(text || "").slice(0, 12000)),
      this.batchSize
    );
    const vectors = [];

    for (const batch of batches) {
      vectors.push(...(await this.requestEmbeddings(batch)));
    }

    return vectors;
  }

  getProviderName() {
    return "openai-compatible";
  }

  getModelName() {
    return this.model;
  }

  getDimensions() {
    return this.dimensions || null;
  }

  getVersion() {
    return `${SEMANTIC_RETRIEVAL_VERSION}:${this.model}`;
  }

  isSemantic() {
    return true;
  }

  getMode() {
    return "semantic";
  }

  getConfigurationState() {
    return this.configurationState;
  }
}

export function createEmbeddingProvider(env = process.env) {
  const providerName = String(env.RAG_EMBEDDING_PROVIDER || "").toLowerCase().trim();
  const hasOpenAICompatibleConfig =
    env.RAG_EMBEDDING_API_KEY && env.RAG_EMBEDDING_BASE_URL && env.RAG_EMBEDDING_MODEL;

  if (providerName === "openai-compatible" || providerName === "openai" || hasOpenAICompatibleConfig) {
    return new OpenAICompatibleEmbeddingProvider({
      apiKey: env.RAG_EMBEDDING_API_KEY,
      baseUrl: env.RAG_EMBEDDING_BASE_URL || "https://api.openai.com/v1",
      model: env.RAG_EMBEDDING_MODEL,
      dimensions: env.RAG_EMBEDDING_DIMENSIONS,
      timeoutMs: env.RAG_EMBEDDING_TIMEOUT_MS,
      batchSize: env.RAG_EMBEDDING_BATCH_SIZE,
    });
  }

  return new HashEmbeddingProvider();
}

export function getEmbeddingProviderStatus(provider = createEmbeddingProvider()) {
  return {
    provider: provider.getProviderName(),
    model: provider.getModelName(),
    dimensions: provider.getDimensions(),
    version: provider.getVersion(),
    semantic: provider.isSemantic(),
    configured: provider.getConfigurationState?.() === "configured",
    state: provider.getConfigurationState?.() || "configured",
    retrievalMode: provider.getMode(),
  };
}

export async function embedChunksWithProvider(chunks = [], provider = createEmbeddingProvider()) {
  const texts = chunks.map((chunk) => `${chunk.heading || ""}\n${chunk.text || ""}`);
  const embeddings = await provider.embedBatch(texts);

  return chunks.map((chunk, index) => ({
    ...chunk,
    embedding: embeddings[index],
    embeddingProvider: provider.getProviderName(),
    embeddingModel: provider.getModelName(),
    embeddingVersion: provider.getVersion(),
    embeddingDimensions: embeddings[index]?.length || provider.getDimensions() || null,
  }));
}
