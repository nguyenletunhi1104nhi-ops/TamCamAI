import { collectDocumentChunks } from "./retrievalService.js";

const validId = value => typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");
export const documentSourceHash = document => String(document.documentMetadata?.sourceHash || document.sourceHash || "");
export function sourcePreview(document, { userId, chunkId, sourceHash = "" } = {}) {
  if (!document || !userId || document.userId !== userId) return { status: 404, error: "Nguồn không còn tồn tại hoặc bạn không còn quyền truy cập." };
  if (sourceHash && sourceHash !== documentSourceHash(document)) return { status: 409, error: "Tài liệu đã thay đổi. Hãy hỏi lại để lấy nguồn mới nhất." };
  const chunk = collectDocumentChunks(document).find(item => item.id === chunkId);
  if (!chunk) return { status: 404, error: "Không còn tìm thấy đoạn trích này. Hãy hỏi lại để truy xuất nguồn mới." };
  return { status: 200, source: {
    documentId: document.id, chunkId: chunk.id, fileName: chunk.fileName,
    documentType: chunk.documentType, heading: chunk.heading, excerpt: String(chunk.text).slice(0, 2600),
    ...(Number.isInteger(chunk.page) && chunk.page > 0 ? { page: chunk.page } : {}),
    ...(Number.isInteger(chunk.lineStart) && chunk.lineStart > 0 ? { lineStart: chunk.lineStart } : {}),
    sourceHash: documentSourceHash(document),
    // Ingestion retains extracted text, not the original binary. Never invent a URL.
    originalAvailable: false,
  } };
}

export function createDocumentSourceHandler({ loadDocument }) {
  return async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const { documentId, chunkId, sourceHash } = req.body || {};
    if (!validId(documentId) || typeof chunkId !== "string" || !chunkId || chunkId.length > 200 || (sourceHash != null && (typeof sourceHash !== "string" || sourceHash.length > 128))) {
      return res.status(400).json({ success: false, message: "Thông tin nguồn không hợp lệ." });
    }
    try {
      const document = await loadDocument(documentId);
      const result = sourcePreview(document, { userId: req.authUser.uid, chunkId, sourceHash });
      return res.status(result.status).json(result.source ? { success: true, source: result.source } : { success: false, message: result.error });
    } catch {
      return res.status(503).json({ success: false, message: "Chưa kiểm tra được quyền truy cập nguồn. Bạn hãy thử lại." });
    }
  };
}

export async function retrieveOwnedDocumentChunks({ userId, query, documents, retrieve, topK }) {
  const owned = documents.filter(item => item.userId === userId);
  if (!owned.length) return { chunks: [], citations: [], topK: 0, retrievalMode: "unavailable", evidenceSufficient: false, failure: "no-accessible-documents" };
  const result = await retrieve({ userId, query, documents: owned, documentIds: owned.map(item => item.id), topK });
  // Vectors can outlive a deleted/reassigned document or an old ingestion revision.
  const chunks = [];
  for (const candidate of result.chunks || []) {
    const document = owned.find(item => item.id === candidate.documentId);
    const preview = sourcePreview(document, { userId, chunkId: candidate.id, sourceHash: candidate.metadata?.sourceHash });
    if (!preview.source) continue;
    chunks.push({ ...preview.source, id: candidate.id, text: preview.source.excerpt,
      score: candidate.score, semanticScore: candidate.semanticScore, lexicalScore: candidate.lexicalScore,
      metadata: { sourceHash: preview.source.sourceHash } });
  }
  const citations = chunks.map((chunk, index) => ({ citationId: `S${index + 1}`, documentId: chunk.documentId, chunkId: chunk.id,
    fileName: chunk.fileName, documentType: chunk.documentType, heading: chunk.heading, page: chunk.page || null,
    lineStart: chunk.lineStart || null, sourceHash: chunk.metadata.sourceHash }));
  return { ...result, chunks, citations, topK: chunks.length, evidenceSufficient: result.evidenceSufficient && chunks.length > 0 };
}
