import {
  createEmbeddingProvider,
  cosineSimilarity,
  embedTextWithHash,
  getEmbeddingProviderStatus,
  normalizeEmbeddingText,
} from "./embeddingProvider.js";
import { createVectorStore } from "./vectorStore.js";

const DEFAULT_TOP_K = 6;
const SEMANTIC_MIN_SCORE = 0.24;
const DEGRADED_MIN_SCORE = 0.04;
const DEGRADED_EVIDENCE_MIN_LEXICAL = 0.14;
const STOPWORDS = new Set([
  "tai",
  "lieu",
  "file",
  "nay",
  "nao",
  "noi",
  "ve",
  "gi",
  "la",
  "co",
  "cua",
  "cho",
  "toi",
  "ban",
  "trong",
  "hien",
  "tai",
  "the",
  "nao",
  "what",
  "the",
  "this",
  "that",
  "document",
]);

function tokenize(text) {
  return normalizeEmbeddingText(text)
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
}

function keywordOverlapScore(query, text) {
  const queryTokens = new Set(tokenize(query));
  if (!queryTokens.size) return 0;

  const textTokens = new Set(tokenize(text));
  let matched = 0;

  queryTokens.forEach((token) => {
    if (textTokens.has(token)) {
      matched += 1;
    }
  });

  if (queryTokens.size >= 3 && matched < 2) {
    return 0;
  }

  return matched / queryTokens.size;
}

function normalizeChunk(document, chunk, fallbackIndex) {
  const sourceText = chunk?.text || chunk?.content || "";
  if (!sourceText) return null;

  return {
    id: chunk.id || `${document.id || document.sourceHash || "doc"}_${fallbackIndex}`,
    documentId: document.id || document.documentId || "",
    fileName: document.fileName || document.file?.name || chunk.source || "Tài liệu",
    documentType:
      chunk.documentType ||
      document.documentClassification?.documentType ||
      document.documentType ||
      "",
    text: sourceText,
    heading: chunk.heading || chunk.sectionTitle || "",
    page: chunk.page || null,
    lineStart: chunk.lineStart || null,
    embedding: Array.isArray(chunk.embedding) ? chunk.embedding : null,
    metadata: {
      chunkIndex: chunk.chunkIndex ?? fallbackIndex,
      sourceHash: document.documentMetadata?.sourceHash || document.sourceHash || "",
      processingVersion:
        chunk.embeddingVersion ||
        document.processingVersion ||
        document.documentMetadata?.processingVersion ||
        "",
    },
  };
}

function normalizeVectorRecord(record, fallbackIndex = 0) {
  return {
    id: record.chunkId || record.id || `vector_${fallbackIndex}`,
    documentId: record.documentId || "",
    fileName: record.fileName || "Tài liệu",
    documentType: record.documentType || "",
    text: record.text || "",
    heading: record.heading || "",
    page: record.page || null,
    lineStart: record.lineStart || null,
    embedding: Array.isArray(record.embedding) ? record.embedding : null,
    metadata: {
      chunkIndex: record.chunkIndex ?? fallbackIndex,
      sourceHash: record.sourceHash || "",
      processingVersion: record.indexVersion || record.embeddingVersion || "",
      embeddingProvider: record.embeddingProvider || "",
      embeddingModel: record.embeddingModel || "",
      embeddingVersion: record.embeddingVersion || "",
      embeddingDimensions: record.embeddingDimensions || null,
    },
    semanticScore: Number(record.semanticScore || 0),
  };
}

export function collectDocumentChunks(document) {
  if (!document) return [];

  const chunks = Array.isArray(document.documentChunks) ? document.documentChunks : [];

  if (chunks.length > 0) {
    return chunks
      .map((chunk, index) => normalizeChunk(document, chunk, index))
      .filter(Boolean);
  }

  const fallbackText =
    document.text ||
    document.documentText ||
    document.textPreview ||
    document.documentSummaryText ||
    "";

  if (!fallbackText) return [];

  return [
    normalizeChunk(
      document,
      {
        id: `${document.id || "doc"}_fallback_001`,
        text: String(fallbackText).slice(0, 2500),
        heading: "Preview",
      },
      0
    ),
  ].filter(Boolean);
}

function scoreLegacyChunks({ query, documents, documentIds, userId, topK }) {
  const allowedDocumentIds = new Set((documentIds || []).filter(Boolean));
  const queryEmbedding = embedTextWithHash(query);
  const normalizedQuery = normalizeEmbeddingText(query);

  const candidates = (Array.isArray(documents) ? documents : [])
    .filter((document) => {
      if (!document) return false;
      if (userId && document.userId !== userId) return false;
      if (allowedDocumentIds.size && !allowedDocumentIds.has(document.id)) return false;
      return true;
    })
    .flatMap((document) => collectDocumentChunks(document));

  return candidates
    .map((chunk) => {
      const semanticScore = cosineSimilarity(
        queryEmbedding,
        chunk.embedding || embedTextWithHash(`${chunk.heading}\n${chunk.text}`)
      );
      const lexicalScore = keywordOverlapScore(normalizedQuery, `${chunk.heading}\n${chunk.text}`);
      const exactFileBoost = normalizeEmbeddingText(chunk.fileName).includes(normalizedQuery)
        ? 0.08
        : 0;
      const score = semanticScore * 0.58 + lexicalScore * 0.34 + exactFileBoost;

      return {
        ...chunk,
        score: Number(score.toFixed(4)),
        semanticScore: Number(semanticScore.toFixed(4)),
        lexicalScore: Number(lexicalScore.toFixed(4)),
      };
    })
    .filter((chunk) => chunk.score > DEGRADED_MIN_SCORE || chunk.lexicalScore > 0)
    .sort((first, second) => second.score - first.score)
    .slice(0, Math.max(1, Math.min(12, Number(topK) || DEFAULT_TOP_K)));
}

function buildCitations(chunks = []) {
  return chunks.map((chunk, index) => ({
    citationId: `S${index + 1}`,
    documentId: chunk.documentId,
    fileName: chunk.fileName,
    chunkId: chunk.id,
    heading: chunk.heading,
    page: chunk.page,
    lineStart: chunk.lineStart,
    score: chunk.score,
    semanticScore: chunk.semanticScore,
    lexicalScore: chunk.lexicalScore,
  }));
}

function validateCitations(chunks = [], citations = []) {
  const chunkIds = new Set(chunks.map((chunk) => chunk.id).filter(Boolean));
  const invalid = citations.filter((citation) => !chunkIds.has(citation.chunkId));

  return {
    ok: invalid.length === 0,
    invalidCount: invalid.length,
  };
}

function rerankWithLexicalBoost({ chunks = [], query = "", semanticWeight = 0.82 }) {
  const normalizedQuery = normalizeEmbeddingText(query);

  return chunks
    .map((chunk) => {
      const lexicalScore = keywordOverlapScore(normalizedQuery, `${chunk.heading}\n${chunk.text}`);
      const semanticScore = Number(chunk.semanticScore || 0);
      const score = semanticScore * semanticWeight + lexicalScore * (1 - semanticWeight);

      return {
        ...chunk,
        score: Number(score.toFixed(4)),
        semanticScore: Number(semanticScore.toFixed(4)),
        lexicalScore: Number(lexicalScore.toFixed(4)),
      };
    })
    .sort((first, second) => second.score - first.score);
}

export async function retrieveRelevantChunks({
  userId = "",
  query = "",
  documents = [],
  documentIds = [],
  topK = DEFAULT_TOP_K,
  embeddingProvider = null,
  vectorStore = null,
} = {}) {
  const startedAt = Date.now();
  const provider = embeddingProvider || createEmbeddingProvider();
  const providerStatus = getEmbeddingProviderStatus(provider);
  let store = vectorStore || null;
  let storeCreationFailure = null;
  if (!store && (provider.isSemantic() || !documents.length)) {
    try {
      store = createVectorStore();
    } catch {
      storeCreationFailure = "vector-store-create-failed";
    }
  }
  const requestedTopK = Math.max(1, Math.min(12, Number(topK) || DEFAULT_TOP_K));
  let retrievalMode = provider.isSemantic() ? "semantic" : "degraded_lexical";
  let failure = null;
  let chunks = [];
  let vectorCandidatesLoaded = 0;

  try {
    if (store?.isConfigured?.()) {
      const queryEmbedding = await provider.embedText(query);
      const vectorResults = await store.search({
        userId,
        documentIds,
        queryVector: queryEmbedding,
        topK: Math.max(requestedTopK * 3, requestedTopK),
      });
      vectorCandidatesLoaded = vectorResults.length;
      chunks = rerankWithLexicalBoost({
        chunks: vectorResults.map(normalizeVectorRecord),
        query,
        semanticWeight: provider.isSemantic() ? 0.86 : 0.58,
      })
        .filter((chunk) =>
          provider.isSemantic()
            ? chunk.score >= SEMANTIC_MIN_SCORE
            : chunk.score >= DEGRADED_MIN_SCORE || chunk.lexicalScore > 0
        )
        .slice(0, requestedTopK);
    } else {
      retrievalMode = "unavailable";
      failure = storeCreationFailure || "vector-store-unavailable";
    }
  } catch {
    retrievalMode = provider.isSemantic() ? "unavailable" : "degraded_lexical";
    failure = "semantic-retrieval-failed";
  }

  const shouldUseLegacyFallback =
    !provider.isSemantic() || failure || vectorCandidatesLoaded === 0;

  if (!chunks.length && documents.length > 0 && shouldUseLegacyFallback) {
    const legacyChunks = scoreLegacyChunks({
      query,
      documents,
      documentIds,
      userId,
      topK: requestedTopK,
    });

    if (legacyChunks.length > 0) {
      chunks = legacyChunks;
      retrievalMode = provider.isSemantic() && failure ? "degraded_lexical" : "degraded_lexical";
      failure = failure || "semantic-index-empty";
    }
  }

  const citations = buildCitations(chunks);
  const citationValidation = validateCitations(chunks, citations);
  const bestScore = Number(chunks[0]?.score || 0);
  const evidenceSufficient = retrievalMode === "semantic"
    ? chunks.length > 0 && bestScore >= SEMANTIC_MIN_SCORE
    : chunks.length > 0 &&
      Number(chunks[0]?.lexicalScore || 0) >= DEGRADED_EVIDENCE_MIN_LEXICAL &&
      bestScore >= DEGRADED_MIN_SCORE;

  return {
    query,
    topK: chunks.length,
    retrievalProvider:
      retrievalMode === "semantic" ? "tamcam-vector-store" : "tamcam-degraded-lexical",
    retrievalMode,
    semanticAvailable: provider.isSemantic() && retrievalMode === "semantic",
    evidenceSufficient,
    failure,
    embeddingProvider: providerStatus.provider,
    embeddingModel: providerStatus.model,
    embeddingVersion: providerStatus.version,
    embeddingDimensions: providerStatus.dimensions,
    vectorCandidatesLoaded,
    elapsedMs: Date.now() - startedAt,
    chunks,
    citations,
    citationValidation,
  };
}

export function buildGroundedAnswer({ retrieval = null } = {}) {
  const chunks = retrieval?.chunks || [];

  if (!chunks.length || retrieval?.evidenceSufficient === false) {
    return {
      answer:
        "Mình chưa tìm thấy đoạn nào trong tài liệu đủ liên quan để trả lời chắc chắn. Bạn có thể hỏi rõ tên file, phần cần tìm, hoặc upload lại tài liệu cần tra cứu.",
      confidenceLevel: "LOW",
      retrievalMode: retrieval?.retrievalMode || "unavailable",
      citations: [],
    };
  }

  const evidenceLines = chunks.slice(0, 4).map((chunk, index) => {
    const citation = retrieval.citations[index];
    const snippet = chunk.text.replace(/\s+/g, " ").slice(0, 360);
    return `${index + 1}. ${snippet}${citation ? ` [${citation.citationId}]` : ""}`;
  });

  return {
    answer: [
      retrieval.retrievalMode === "semantic"
        ? "Mình tìm thấy các đoạn liên quan bằng semantic retrieval:"
        : "Mình tìm thấy các đoạn liên quan bằng chế độ dự phòng lexical:",
      ...evidenceLines,
      "",
      "Bạn muốn mình tóm tắt, giải thích sâu hơn, hay chuyển phần này thành task nháp để bạn duyệt?",
    ].join("\n"),
    confidenceLevel: chunks[0].score >= 0.28 ? "MEDIUM" : "LOW",
    retrievalMode: retrieval.retrievalMode,
    citations: retrieval.citations,
  };
}
