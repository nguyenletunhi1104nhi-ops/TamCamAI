import { decodeFileName, buildFileInfo, isSpreadsheetFile, inferSpreadsheetRouter } from "./utils/documentParserCore.js";
import { parseDocument } from "./utils/documentParser.js";
import { DocumentParseError, DOCUMENT_LIMITS } from "./utils/documentLimits.js";
import { createDocumentUpload, createDocumentAdmission, documentUploadError } from "./utils/documentUpload.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
  buildDocumentIntelligence,
  extractTasks,
  inferLocalDocumentMetadata,
  normalizeExtractedTasks,
} from "./utils/extractTasks.js";
import {
  buildSemanticDocumentIntelligence,
  chunkDocument,
} from "./utils/documentIntelligence.js";
import {
  createEmbeddingProvider,
  embedChunksWithProvider,
  getEmbeddingProviderStatus,
} from "./utils/embeddingProvider.js";
import {
  buildGroundedAnswer,
  retrieveRelevantChunks,
} from "./utils/retrievalService.js";
import { createVectorStore, getVectorStoreStatus } from "./utils/vectorStore.js";
import { createDocumentSourceHandler, retrieveOwnedDocumentChunks } from "./utils/documentSources.js";
import {
  extractBearerToken,
  requireFirebaseRequest,
} from "./utils/firebaseToken.js";
import { createAiActionServerRuntime } from "./utils/aiActionServerRuntime.js";
import { createFirestoreActionDeps } from "./utils/aiActionFirestoreDeps.js";
import { ContextReadLimitError } from "./utils/boundedFirestoreRead.js";
import { createContextBuilder } from "./utils/contextBuilder.js";
import {
  detectForgetMemoryIntent,
  detectMemoryCandidates,
  isExplicitMemoryCommand,
  isMemoryRecallQuestion,
} from "./utils/memoryDetector.js";
import { createMemoryService } from "./utils/memoryService.js";
import { getAdminFieldValue, getAdminFirestore } from "./utils/serverFirebase.js";

import { createRequestLimiter } from "./utils/requestLimits.js";
import { operationalMetrics, observeDatabaseRead, observeRetrieval } from "./utils/operationalMetrics.js";
import { createWorkspaceRouter } from "./routes/workspaces.js";
import { rejectUnsupportedWorkspaceScope } from "./utils/workspaceBoundary.js";

dotenv.config();

const app = express();
const limitAuthenticatedRequest = createRequestLimiter();
const PORT = process.env.PORT || 5000;
const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  "http://127.0.0.1:8000/analyze-document";
const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGINS ||
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173,http://localhost:5175"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || CLIENT_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS blocked origin: ${origin}`));
    },
  })
);
app.use(express.json({ limit: "256kb" }));
app.use("/api/workspaces", requireFirebaseRequest, limitAuthenticatedRequest, createWorkspaceRouter());
app.use("/api", rejectUnsupportedWorkspaceScope);

const upload = createDocumentUpload();
const admitDocumentUpload = createDocumentAdmission();

function createSpreadsheetTasks(file) {
  const fileName = decodeFileName(file.originalname);

  return [
    {
      title: `Tong hop du lieu tu ${fileName}`,
      description:
        "Kiem tra bang du lieu, tong hop theo tung nguoi/nhan vien va rut ra cac diem can chu y.",
      category: "Work",
      type: "Task",
      domain: "Data Analysis",
      difficulty: "Trung bình",
      necessity: "Cao",
      priority: "Cao",
      startDate: "",
      deadline: "",
      startTime: "08:00",
      endTime: "09:00",
      estimate: "1 giờ",
      reminder: "Đúng ngày",
      assignee: "Tôi",
      status: "To do",
      completed: false,
      suggestedSteps: [
        "Xac dinh cac cot chinh trong file",
        "Nhom du lieu theo tung nguoi hoac phong ban",
        "Tong hop so lieu quan trong",
        "Ghi lai cac bat thuong hoac viec can xu ly",
        "Xuat ket qua thanh danh sach viec can lam",
      ],
    },
  ];
}

function buildAnalyzeResponse({
  file,
  text,
  documentType,
  documentPurpose,
  analysisSource,
  tasks,
  dataInsights,
  dataAnalysis,
  summary,
  insights,
  anomalies,
  predictions,
  chartSuggestions,
  recommendedActions,
  suggestedTasks,
  isActionable,
  documentSummaryText,
}) {
  const normalizedTasks = normalizeExtractedTasks(
    text,
    Array.isArray(tasks) ? tasks : []
  );
  const intelligence = buildDocumentIntelligence(text, normalizedTasks);
  const analysisRouter =
    dataInsights?.analysisRouter ||
    (isSpreadsheetFile(file)
      ? inferSpreadsheetRouter({
          file,
          text,
          sheets: dataInsights?.sheets || [],
          numericColumns: dataInsights?.numericColumns || [],
          predictions: dataInsights?.predictions || [],
        })
      : null);
  const nonActionableTypes = new Set([
    "REFERENCE_PROCESS_DOCUMENT",
    "KNOWLEDGE_ONLY",
    "GENERAL_DOCUMENT",
    "LOCAL_ANALYSIS",
  ]);
  const finalIsActionable =
    typeof isActionable === "boolean"
      ? isActionable && normalizedTasks.length > 0
      : normalizedTasks.length > 0 && !nonActionableTypes.has(documentType);

  if (dataInsights) {
    intelligence.documentSummary = {
      ...intelligence.documentSummary,
      keyDetails: [
        ...(intelligence.documentSummary?.keyDetails || []),
        ...dataInsights.summary,
      ],
      nextActions: [
        ...(intelligence.documentSummary?.nextActions || []),
        "Phân tích các cột số để tìm nhóm cao/thấp và điểm bất thường.",
        "Chọn biểu đồ phù hợp để trực quan hóa dữ liệu quan trọng.",
      ],
    };
  }

  const semanticIntelligence = buildSemanticDocumentIntelligence({
    file,
    text,
    documentType,
    existingIntelligence: intelligence,
    tasks: normalizedTasks,
    dataInsights,
    analysisRouter,
  });
  const finalDocumentType =
    semanticIntelligence.documentClassification?.documentType || documentType;

  return {
    success: true,
    file: buildFileInfo(file),
    documentType: finalDocumentType,
    legacyDocumentType: documentType,
    documentPurpose,
    analysisRouter,
    isActionable: finalIsActionable,
    documentSummaryText:
      documentSummaryText ||
      intelligence.documentSummary?.overview ||
      documentPurpose ||
      "",
    analysisSource,
    textLength: text.length,
    documentText: text,
    textPreview: text.slice(0, 1000),
    tasks: normalizedTasks,
    dataInsights: dataInsights || null,
    dataAnalysis: dataAnalysis || null,
    summary: typeof summary === "string" ? summary : "",
    insights: Array.isArray(insights) ? insights : dataInsights?.summary || [],
    anomalies: Array.isArray(anomalies) ? anomalies : dataInsights?.outliers || [],
    predictions: Array.isArray(predictions)
      ? predictions
      : dataInsights?.predictions || [],
    chartSuggestions: Array.isArray(chartSuggestions)
      ? chartSuggestions
      : dataInsights?.chartSuggestions || [],
    recommendedActions: Array.isArray(recommendedActions)
      ? recommendedActions
      : dataInsights?.recommendedActions || dataInsights?.predictiveActions || [],
    suggestedTasks: normalizeExtractedTasks(
      text,
      Array.isArray(suggestedTasks) ? suggestedTasks : []
    ),
    ...intelligence,
    ...semanticIntelligence,
    sourceHash: semanticIntelligence.documentMetadata?.sourceHash || "",
    documentSections: intelligence.documentSections || [],
    keywords: intelligence.keywords || [],
  };
}

function createFallbackAnalysis(file, text, _reason, dataInsights = null) {
  const metadata = inferLocalDocumentMetadata(text, file);
  const router = dataInsights?.analysisRouter;
  const tasks =
    isSpreadsheetFile(file) &&
    router?.primaryPipeline !== "descriptive_data_analysis" &&
    router?.primaryPipeline !== "predictive_data_analysis"
      ? []
      : isSpreadsheetFile(file)
      ? createSpreadsheetTasks(file)
      : extractTasks(text);

  console.warn(
    "Using local document analyzer fallback:",
    "AI service unavailable"
  );

  return buildAnalyzeResponse({
    file,
    text,
    documentType: metadata.documentType,
    documentPurpose: metadata.documentPurpose,
    analysisSource: "local-analyzer",
    tasks,
    dataInsights,
  });
}

async function analyzeWithAiService(file, text, dataInsights = null, authToken = "") {
  const aiResponse = await fetch(AI_SERVICE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      text,
      file_name: file.originalname,
      data_insights: dataInsights,
    }),
    signal: AbortSignal.timeout(30000),
  });

  const aiData = await aiResponse.json().catch(() => null);

  if (!aiData) {
    throw new Error(
      `AI service returned invalid JSON (${aiResponse.status})`
    );
  }

  console.log("AI document analysis completed", { success: aiData?.success === true });

  if (!aiResponse.ok) {
    const error = new Error(
      aiData?.documentPurpose ||
        aiData?.message ||
        `AI service failed with HTTP ${aiResponse.status}`
    );
    error.status = aiResponse.status;
    throw error;
  }

  if (aiData?.success !== true) {
    throw new Error(
      aiData?.documentPurpose ||
        "AI service returned success=false"
    );
  }

  return buildAnalyzeResponse({
    file,
    text,
    documentType: aiData.documentType || "AI_ANALYSIS",
    documentPurpose:
      aiData.documentPurpose || "AI service analyzed the document.",
    analysisSource: "ai-service",
    tasks: aiData.isActionable === false ? [] : aiData.tasks,
    isActionable: Boolean(aiData.isActionable),
    documentSummaryText: aiData.documentSummary || "",
    dataInsights,
    dataAnalysis: aiData.dataAnalysis,
    summary: aiData.summary,
    insights: aiData.insights,
    anomalies: aiData.anomalies,
    predictions: aiData.predictions,
    chartSuggestions: aiData.chartSuggestions,
    recommendedActions: aiData.recommendedActions,
    suggestedTasks: aiData.suggestedTasks,
  });
}


app.get("/", (req, res) => {
  res.json({
    message: "TamCam AI Server is running",
  });
});

function getAiServiceBaseUrl() {
  try {
    const url = new URL(AI_SERVICE_URL);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "";
  }
}

async function checkAiServiceHealth() {
  const baseUrl = getAiServiceBaseUrl();

  if (!baseUrl) {
    return {
      ok: false,
      status: "invalid-url",
      message: "AI_SERVICE_URL is not a valid URL.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);

  try {
    const response = await fetch(baseUrl, {
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));

    return {
      ok: response.ok,
      status: response.status,
      url: baseUrl,
      service: data.service || "TamCam AI Service",
      message: data.status || response.statusText,
    };
  } catch (error) {
    return {
      ok: false,
      status: error.name === "AbortError" ? "timeout" : "unreachable",
      url: baseUrl,
      message: error.message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

app.get("/api/health", async (req, res) => {
  const aiService = await checkAiServiceHealth();
  const allOk = aiService.ok;
  const embeddingProvider = createEmbeddingProvider();
  const vectorStore = createVectorStore();

  res.status(allOk ? 200 : 503).json({
    success: allOk,
    checkedAt: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    services: {
      node: {
        ok: true,
        status: "running",
        port: PORT,
      },
      aiService,
      configuration: {
        aiServiceUrlConfigured: Boolean(AI_SERVICE_URL),
        clientOriginsConfigured: CLIENT_ORIGINS.length > 0,
        clientOrigins: CLIENT_ORIGINS,
      },
      semanticRag: {
        embedding: getEmbeddingProviderStatus(embeddingProvider),
        vectorStore: getVectorStoreStatus(vectorStore),
        defaultMode:
          embeddingProvider.isSemantic() && vectorStore.isConfigured()
            ? "semantic"
            : embeddingProvider.isSemantic()
              ? "unavailable"
              : "degraded_lexical",
        productionReady:
          embeddingProvider.isSemantic() &&
          getEmbeddingProviderStatus(embeddingProvider).configured &&
          vectorStore.isConfigured() &&
          getVectorStoreStatus(vectorStore).productionIndex,
      },
    },
  });
});

app.post("/api/ai-actions/execute", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const runtime = createAiActionServerRuntime(createFirestoreActionDeps());
    const result = await runtime.execute({
      authUser: req.authUser,
      body: req.body || {},
    });

    return res.status(result.statusCode).json(result.body);
  } catch {
    console.error("AI action execution error:");

    return res.status(500).json({
      ok: false,
      status: "failed",
      error: "AI_ACTION_EXECUTION_FAILED",
      message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại.",
    });
  }
});

function createMemoryRuntime() {
  const db = getAdminFirestore();
  const FieldValue = getAdminFieldValue();
  const memoryService = createMemoryService({ db, FieldValue });
  const contextBuilder = createContextBuilder({ db, memoryService });

  return {
    memoryService,
    contextBuilder,
  };
}

app.get("/api/memory", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const { memoryService } = createMemoryRuntime();
    const memories = await memoryService.listMemories(req.authUser.uid);

    return res.json({
      success: true,
      memories,
    });
  } catch (error) {
    if (error instanceof ContextReadLimitError) return res.status(error.statusCode).json({ success: false, code: error.code, message: error.message });
    console.error("Memory list error:");

    return res.status(500).json({
      success: false,
      message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại.",
    });
  }
});

app.post("/api/memory", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const { memoryService } = createMemoryRuntime();
    const result = await memoryService.saveMemory(req.authUser.uid, req.body?.memory || req.body || {});

    return res.status(result.ok ? 200 : 422).json({
      success: result.ok,
      ...result,
    });
  } catch {
    console.error("Memory save error:");

    return res.status(500).json({
      success: false,
      message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại.",
    });
  }
});

app.patch("/api/memory/:memoryId", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const { memoryService } = createMemoryRuntime();
    const result = await memoryService.updateMemory(
      req.authUser.uid,
      req.params.memoryId,
      req.body?.patch || req.body || {}
    );

    return res.status(result.ok ? 200 : result.status === "not_found" ? 404 : 422).json({
      success: result.ok,
      ...result,
    });
  } catch {
    console.error("Memory update error:");

    return res.status(500).json({
      success: false,
      message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại.",
    });
  }
});

app.delete("/api/memory/:memoryId", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const { memoryService } = createMemoryRuntime();
    const result = await memoryService.forgetMemory(req.authUser.uid, {
      memoryId: req.params.memoryId,
    });

    return res.status(result.ok ? 200 : 404).json({
      success: result.ok,
      ...result,
    });
  } catch {
    console.error("Memory delete error:");

    return res.status(500).json({
      success: false,
      message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại.",
    });
  }
});

app.post("/api/memory/extract", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const message = String(req.body?.message || "");
    const { memoryService } = createMemoryRuntime();
    const forgetIntent = detectForgetMemoryIntent(message);

    if (forgetIntent) {
      const result = await memoryService.forgetMemory(req.authUser.uid, forgetIntent);

      return res.json({
        success: true,
        action: "forget",
        handled: true,
        result,
        reply: result.ok
          ? `Đã xóa khỏi bộ nhớ: ${result.memory.summary}`
          : "Mình chưa tìm thấy thông tin phù hợp để xóa trong bộ nhớ.",
      });
    }

    if (isMemoryRecallQuestion(message)) {
      const memories = await memoryService.listMemories(req.authUser.uid);

      return res.json({
        success: true,
        action: "recall",
        handled: true,
        memories,
        reply:
          memories.length > 0
            ? `Mình đang nhớ ${memories.length} thông tin ổn định về bạn:\n${memories
                .slice(0, 8)
                .map((memory, index) => `${index + 1}. ${memory.summary}`)
                .join("\n")}`
            : "Hiện mình chưa lưu thông tin ổn định nào về bạn.",
      });
    }

    const candidates = detectMemoryCandidates(message);
    const results = [];

    for (const candidate of candidates) {
      results.push(await memoryService.upsertCandidate(req.authUser.uid, candidate));
    }

    const persisted = results.filter((result) => result.ok);

    return res.json({
      success: true,
      action: "remember",
      handled: isExplicitMemoryCommand(message) && persisted.length > 0,
      candidates,
      results,
      persisted,
      reply:
        persisted.length > 0
          ? `Đã ghi nhớ: ${persisted.map((result) => result.memory.summary).join("; ")}`
          : "",
    });
  } catch {
    console.error("Memory extraction failed", { code: "unavailable" });

    return res.status(500).json({
      success: false,
      message: "Chưa xử lý được bộ nhớ. Bạn hãy thử lại.",
    });
  }
});

app.post("/api/context/build", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const { contextBuilder } = createMemoryRuntime();
    const context = await contextBuilder.buildUserContext({
      userId: req.authUser.uid,
      message: req.body?.message || "",
      conversationId: req.body?.conversationId || "",
      timezone: req.body?.timezone,
    });

    return res.json({
      success: true,
      context,
    });
  } catch (error) {
    if (error instanceof ContextReadLimitError) return res.status(error.statusCode).json({ success: false, code: error.code, message: error.message });
    console.error("Context build failed", { code: "unavailable" });

    return res.status(500).json({
      success: false,
      message: "Chưa tải được ngữ cảnh. Bạn hãy thử lại.",
    });
  }
});

async function loadUserDocumentsForRetrieval(userId, documentIds = []) {
  const db = getAdminFirestore();
  const allowedDocumentIds = new Set((documentIds || []).filter(Boolean));

  if (allowedDocumentIds.size > 0) {
    const snapshots = await Promise.all(
      [...allowedDocumentIds].slice(0, 10).map(async (documentId) => {
        const snapshot = await observeDatabaseRead(() => db.collection("documents").doc(documentId).get());
        return snapshot.exists ? { ...snapshot.data(), id: snapshot.id } : null;
      })
    );

    return snapshots.filter(
      (document) => document && document.userId === userId
    );
  }

  const snapshot = await observeDatabaseRead(() => db
    .collection("documents")
    .where("userId", "==", userId)
    .limit(20)
    .get());

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
}

async function reindexUserDocument({ userId, documentId }) {
  const db = getAdminFirestore();
  const documentSnapshot = await db.collection("documents").doc(documentId).get();

  if (!documentSnapshot.exists) {
    const error = new Error("Document not found.");
    error.statusCode = 404;
    throw error;
  }

  const document = {
    id: documentSnapshot.id,
    ...documentSnapshot.data(),
  };

  if (document.userId !== userId) {
    const error = new Error("Document does not belong to this user.");
    error.statusCode = 403;
    throw error;
  }

  const provider = createEmbeddingProvider();
  const vectorStore = createVectorStore({ db });
  const embeddingStatus = getEmbeddingProviderStatus(provider);
  const vectorStoreStatus = getVectorStoreStatus(vectorStore);
  const currentSourceHash =
    document.documentMetadata?.sourceHash ||
    document.sourceHash ||
    "";
  const currentIndex = document.semanticIndex || {};
  const currentChunkCount = Array.isArray(document.documentChunks)
    ? document.documentChunks.length
    : 0;

  if (
    currentIndex.status === "ready" &&
    currentIndex.sourceHash === currentSourceHash &&
    currentIndex.embeddingVersion === embeddingStatus.version &&
    currentIndex.indexVersion === vectorStoreStatus.indexVersion &&
    Number(currentIndex.indexedCount || 0) === currentChunkCount &&
    currentChunkCount > 0
  ) {
    return {
      ok: true,
      status: "skipped_current",
      indexedCount: currentIndex.indexedCount,
      retrievalMode: currentIndex.retrievalMode || provider.getMode(),
      semanticIndex: currentIndex,
    };
  }

  const baseChunks = Array.isArray(document.documentChunks) && document.documentChunks.length > 0
    ? document.documentChunks
    : chunkDocument({
        text:
          document.documentText ||
          document.text ||
          document.fullText ||
          document.textPreview ||
          "",
        fileName: document.fileName || "",
        documentType:
          document.documentClassification?.documentType ||
          document.documentType ||
          "unknown",
        sourceHash:
          document.documentMetadata?.sourceHash ||
          document.sourceHash ||
          "",
      });

  if (!baseChunks.length) {
    await documentSnapshot.ref.set(
      {
        semanticIndex: {
          status: "no_chunks",
          retrievalMode: "unavailable",
          indexedAt: new Date().toISOString(),
        },
      },
      { merge: true }
    );

    return {
      ok: false,
      status: "no_chunks",
      indexedCount: 0,
      retrievalMode: "unavailable",
      embedding: getEmbeddingProviderStatus(provider),
    };
  }

  const embeddedChunks = await embedChunksWithProvider(baseChunks, provider);
  const upsertResult = await vectorStore.upsertChunks({
    userId,
    documentId,
    chunks: embeddedChunks,
    documentMetadata: {
      ...(document.documentMetadata || {}),
      fileName: document.fileName || document.documentMetadata?.fileName || "",
      documentType:
        document.documentClassification?.documentType ||
        document.documentType ||
        document.documentMetadata?.documentType ||
        "",
      sourceHash:
        document.documentMetadata?.sourceHash ||
        document.sourceHash ||
        "",
    },
  });
  const semanticIndex = {
    status: provider.isSemantic() ? "ready" : "degraded_lexical",
    retrievalMode: provider.getMode(),
    indexedAt: new Date().toISOString(),
    indexedCount: upsertResult.indexedCount,
    indexVersion: upsertResult.indexVersion,
    searchMode: upsertResult.searchMode || vectorStoreStatus.searchMode,
    sourceHash: currentSourceHash,
    embeddingProvider: embeddingStatus.provider,
    embeddingModel: embeddingStatus.model,
    embeddingVersion: embeddingStatus.version,
    embeddingDimensions: embeddingStatus.dimensions,
  };

  await documentSnapshot.ref.set(
    {
      semanticIndex,
      processingVersion: provider.isSemantic()
        ? "p3.2-real-semantic-v1"
        : document.processingVersion || "p3-semantic-rag-v1",
    },
    { merge: true }
  );

  return {
    ok: true,
    status: semanticIndex.status,
    indexedCount: upsertResult.indexedCount,
    retrievalMode: semanticIndex.retrievalMode,
    semanticIndex,
  };
}

app.post("/api/documents/source", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, createDocumentSourceHandler({
  loadDocument: async id => {
    const snapshot = await observeDatabaseRead(() => getAdminFirestore().collection("documents").doc(id).get());
    return snapshot.exists ? { ...snapshot.data(), id: snapshot.id } : null;
  },
}));

app.post("/api/documents/search", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const query = String(req.body?.query || "").trim().slice(0, 4000);

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Missing search query.",
        errorKind: "query-missing",
      });
    }

    const documentIds = Array.isArray(req.body?.documentIds)
      ? req.body.documentIds
      : [];
    const documents = await loadUserDocumentsForRetrieval(
      req.authUser.uid,
      documentIds
    );
    const retrieval = await observeRetrieval(() => retrieveOwnedDocumentChunks({
      retrieve: retrieveRelevantChunks,
      userId: req.authUser.uid,
      query,
      documents,
      documentIds,
      topK: Math.max(1, Math.min(6, Number(req.body?.topK) || 6)),
    }));

    return res.json({
      success: true,
      retrieval,
      citations: retrieval.citations,
      chunks: retrieval.chunks,
    });
  } catch (error) {
    console.error("Document search failed", { code: error?.code || "unavailable" });

    return res.status(500).json({
      success: false,
      message: "Chưa truy xuất được tài liệu. Bạn hãy thử lại.",
      errorKind: "document-search-failed",
    });
  }
});

app.post("/api/documents/answer", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const query = String(req.body?.query || "").trim().slice(0, 4000);

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Missing question.",
        errorKind: "query-missing",
      });
    }

    const documentIds = Array.isArray(req.body?.documentIds)
      ? req.body.documentIds
      : [];
    const documents = await loadUserDocumentsForRetrieval(
      req.authUser.uid,
      documentIds
    );
    const retrieval = await observeRetrieval(() => retrieveOwnedDocumentChunks({
      retrieve: retrieveRelevantChunks,
      userId: req.authUser.uid,
      query,
      documents,
      documentIds,
      topK: Math.max(1, Math.min(6, Number(req.body?.topK) || 6)),
    }));
    const grounded = buildGroundedAnswer({ query, retrieval });

    return res.json({
      success: true,
      ...grounded,
      retrieval,
    });
  } catch (error) {
    console.error("Document answer failed", { code: error?.code || "unavailable" });

    return res.status(500).json({
      success: false,
      message: "Chưa trả lời được từ tài liệu. Bạn hãy thử lại.",
      errorKind: "document-answer-failed",
    });
  }
});

app.post("/api/documents/reindex", requireFirebaseRequest, limitAuthenticatedRequest, operationalMetrics, async (req, res) => {
  try {
    const documentId = String(req.body?.documentId || "").trim();

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Missing documentId.",
        errorKind: "document-id-missing",
      });
    }

    const result = await reindexUserDocument({
      userId: req.authUser.uid,
      documentId,
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Document reindex failed", { code: error?.code || "unavailable" });

    return res.status(error.statusCode || 500).json({
      success: false,
      message: "Chưa lập chỉ mục được tài liệu. Bạn hãy thử lại.",
      errorKind: "document-reindex-failed",
    });
  }
});

app.post(
  "/api/analyze-document",
  requireFirebaseRequest,
  limitAuthenticatedRequest,
  operationalMetrics,
  admitDocumentUpload,
  upload.single("file"),
  rejectUnsupportedWorkspaceScope,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No file uploaded.",
        });
      }

      const controller = new AbortController();
      const cancelled = () => { if (!res.writableEnded) controller.abort(); };
      req.once("aborted", cancelled); res.once("close", cancelled);
      if (req.aborted || res.destroyed) controller.abort();
      let parsed;
      try { parsed = await parseDocument(req.file, { signal: controller.signal }); }
      finally { req.off("aborted", cancelled); res.off("close", cancelled); }
      const { text, dataInsights } = parsed;
      if (!String(text || "").trim()) {
        return res.status(422).json({ success: false, errorKind: "document-text-unavailable",
          message: "Chưa đọc được văn bản từ tệp. Hãy dùng định dạng có hỗ trợ; với PDF hoặc slide dạng ảnh, hãy tải bản có chữ hoặc đã OCR." });
      }
      let analysis;

      if (req.query.mode === "extract") {
        analysis = createFallbackAnalysis(
          req.file,
          text,
          "AI analysis deferred until the user asks a question.",
          dataInsights
        );
      } else {
        try {
          analysis = await analyzeWithAiService(req.file, text, dataInsights, extractBearerToken(req));
        } catch (error) {
          if (error.status === 401 || error.status === 403) {
            return res.status(error.status).json({
              success: false,
              message: "AI service rejected authentication. Please sign in again or check the Firebase project configuration.",
              errorKind: "ai-auth-rejected",
            });
          }
          analysis = createFallbackAnalysis(req.file, text, error, dataInsights);
        }
      }

      console.log("Extracted characters:", text.length);
      console.log("Analysis source:", analysis.analysisSource);
      console.log("Detected tasks:", analysis.tasks.length);

      return res.json(analysis);
    } catch (error) {
      if (req.aborted || res.destroyed) return;
      if (error instanceof DocumentParseError) {
        if (error.status === 503) res.set("Retry-After", "2");
        return res.status(error.status).json({ success: false, errorKind: error.code, message: error.message });
      }
      console.error("Analyze document failed", { code: error?.code || "unavailable" });

      return res.status(500).json({
        success: false,
        message: "Chưa phân tích được tài liệu. Bạn hãy thử lại.",
      });
    }
  }
);

app.use(documentUploadError);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.type === "entity.too.large") return res.status(413).json({ success: false, message: "Nội dung yêu cầu quá lớn." });
  if (error?.type === "entity.parse.failed") return res.status(400).json({ success: false, message: "Nội dung yêu cầu không hợp lệ." });

  return res.status(500).json({ success: false, message: "Chưa xử lý được yêu cầu. Bạn hãy thử lại." });
});

const httpServer = app.listen(PORT, () => {
  console.log(`TamCam AI Server running on port ${PORT}`);
});
// Limit incomplete request bodies separately from AI response processing time.
httpServer.requestTimeout = DOCUMENT_LIMITS.uploadTimeoutMs;
httpServer.headersTimeout = Math.min(30000, DOCUMENT_LIMITS.uploadTimeoutMs);
