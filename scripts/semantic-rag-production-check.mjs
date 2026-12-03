import {
  createEmbeddingProvider,
  embedChunksWithProvider,
  getEmbeddingProviderStatus,
} from "../server/utils/embeddingProvider.js";
import { retrieveRelevantChunks } from "../server/utils/retrievalService.js";
import { createVectorStore, getVectorStoreStatus } from "../server/utils/vectorStore.js";

const userId = "__tamcam_rag_probe_user__";
const documentId = "__tamcam_rag_probe_doc__";
const syntheticChunks = [
  {
    id: "probe_chunk_001",
    chunkIndex: 0,
    heading: "Warehouse inspection",
    text: "The warehouse inspection starts at 09:00 on Monday. Employees must report before 7:30 AM.",
    source: "tamcam-rag-production-probe.txt",
    documentType: "synthetic_probe",
    tokenCount: 18,
  },
];

async function main() {
  const provider = createEmbeddingProvider();
  const vectorStore = createVectorStore();
  const embedding = getEmbeddingProviderStatus(provider);
  const storeStatus = getVectorStoreStatus(vectorStore);

  const report = {
    checkedAt: new Date().toISOString(),
    embedding,
    vectorStore: storeStatus,
    codeReady: true,
    semanticProviderConfigured: embedding.semantic && embedding.configured,
    vectorIndexConfigured: storeStatus.configured && storeStatus.productionIndex,
    productionVerified: false,
    steps: [],
  };

  if (!report.semanticProviderConfigured || !report.vectorIndexConfigured) {
    report.steps.push({
      ok: false,
      step: "configuration",
      message:
        "Semantic provider or production vector index is not configured. Set RAG_EMBEDDING_* and RAG_VECTOR_STORE=firestore-native.",
    });
    console.log(JSON.stringify(report, null, 2));
    process.exit(process.env.REQUIRE_PRODUCTION_RAG === "1" ? 1 : 0);
  }

  try {
    const embeddedChunks = await embedChunksWithProvider(syntheticChunks, provider);
    report.steps.push({
      ok: true,
      step: "embed",
      dimensions: embeddedChunks[0]?.embeddingDimensions,
    });

    await vectorStore.upsertChunks({
      userId,
      documentId,
      chunks: embeddedChunks,
      documentMetadata: {
        fileName: "tamcam-rag-production-probe.txt",
        documentType: "synthetic_probe",
        sourceHash: "tamcam-rag-production-probe-v1",
      },
    });
    report.steps.push({ ok: true, step: "upsert" });

    const retrieval = await retrieveRelevantChunks({
      userId,
      query: "Buổi kiểm tra kho bắt đầu lúc mấy giờ?",
      documentIds: [documentId],
      embeddingProvider: provider,
      vectorStore,
      topK: 3,
    });
    report.steps.push({
      ok: retrieval.retrievalMode === "semantic" && retrieval.evidenceSufficient,
      step: "search",
      retrievalMode: retrieval.retrievalMode,
      topDocumentId: retrieval.chunks[0]?.documentId || null,
      score: retrieval.chunks[0]?.score || 0,
      evidenceSufficient: retrieval.evidenceSufficient,
    });

    await vectorStore.deleteDocument({ userId, documentId });
    report.steps.push({ ok: true, step: "cleanup" });
    report.productionVerified = report.steps.every((step) => step.ok);
  } catch (error) {
    report.steps.push({
      ok: false,
      step: "runtime",
      message: error?.message || "Unknown production RAG verification failure.",
    });
  }

  console.log(JSON.stringify(report, null, 2));
  process.exit(report.productionVerified ? 0 : process.env.REQUIRE_PRODUCTION_RAG === "1" ? 1 : 0);
}

main().catch((error) => {
  console.error("FAIL semantic rag production check crashed");
  console.error(error);
  process.exit(1);
});
