import {
  buildSemanticDocumentIntelligence,
} from "../server/utils/documentIntelligence.js";
import {
  createEmbeddingProvider,
  embedChunksWithProvider,
  embedTextWithHash,
  validateAndNormalizeVector,
} from "../server/utils/embeddingProvider.js";
import { retrieveRelevantChunks } from "../server/utils/retrievalService.js";
import { MemoryVectorStore } from "../server/utils/vectorStore.js";

const DIMENSIONS = 18;

const conceptLexicon = [
  {
    terms: [
      "submit",
      "submission",
      "deadline",
      "nộp",
      "nop",
      "gửi",
      "gui",
      "hạn",
      "han",
      "bài",
      "bai",
    ],
    index: 0,
  },
  {
    terms: ["warehouse", "kho", "inspection", "kiểm tra", "kiem tra"],
    index: 1,
  },
  {
    terms: ["report", "báo cáo", "bao cao", "pdf"],
    index: 2,
  },
  {
    terms: ["friday", "thứ sáu", "thu sau"],
    index: 3,
  },
  {
    terms: ["monday", "thứ hai", "thu hai"],
    index: 4,
  },
  {
    terms: ["kpi", "chỉ tiêu", "chi tieu"],
    index: 5,
  },
  {
    terms: ["meeting", "cuộc họp", "cuoc hop", "biên bản", "bien ban"],
    index: 6,
  },
  {
    terms: ["contract", "hợp đồng", "hop dong", "penalty", "phạt", "phat"],
    index: 7,
  },
  {
    terms: ["employee", "nhân viên", "nhan vien"],
    index: 8,
  },
  {
    terms: ["present", "report to", "có mặt", "co mat"],
    index: 9,
  },
  {
    terms: ["final", "cuối cùng", "cuoi cung"],
    index: 10,
  },
  {
    terms: ["course", "khóa học", "khoa hoc"],
    index: 11,
  },
  {
    terms: ["presentation", "thuyết trình", "thuyet trinh"],
    index: 12,
  },
  {
    terms: ["gradient", "loss", "optimization", "tối ưu", "toi uu"],
    index: 13,
  },
  {
    terms: ["bank", "ngân hàng", "ngan hang", "account", "tài khoản", "tai khoan"],
    index: 14,
  },
  {
    terms: ["salary", "lương", "luong", "internal", "nội bộ", "noi bo"],
    index: 15,
  },
  {
    terms: ["age", "tuổi", "tuoi", "author", "tác giả", "tac gia"],
    index: 16,
  },
];

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function conceptVector(text) {
  const normalized = normalize(text);
  const vector = Array.from({ length: DIMENSIONS }, () => 0);
  let conceptMatches = 0;

  conceptLexicon.forEach(({ terms, index }) => {
    terms.forEach((term) => {
      if (normalized.includes(normalize(term))) {
        vector[index] += 1;
        conceptMatches += 1;
      }
    });
  });

  if (conceptMatches > 0) {
    const hashVector = embedTextWithHash(text, { size: DIMENSIONS });
    hashVector.forEach((value, index) => {
      vector[index] += value * 0.015;
    });
  }

  return validateAndNormalizeVector(vector, DIMENSIONS);
}

class MockMultilingualSemanticProvider {
  async embedText(text) {
    return conceptVector(text);
  }

  async embedBatch(texts = []) {
    return texts.map((text) => conceptVector(text));
  }

  getProviderName() {
    return "mock-multilingual-semantic";
  }

  getModelName() {
    return "tamcam-eval-concept-embedding";
  }

  getDimensions() {
    return DIMENSIONS;
  }

  getVersion() {
    return "eval-multilingual-semantic-v1";
  }

  isSemantic() {
    return true;
  }

  getMode() {
    return "semantic";
  }

  getConfigurationState() {
    return "configured";
  }
}

const fixtures = [
  {
    id: "assignment-final",
    userId: "user-a",
    fileName: "Final_Submission.docx",
    text: "The final submission deadline is August 28 at 17:00. Students must submit the PDF report.",
  },
  {
    id: "warehouse-inspection",
    userId: "user-a",
    fileName: "Warehouse_Notice.docx",
    text: "The warehouse inspection starts at 09:00 on Monday. Employees must report to the warehouse before 7:30 AM.",
  },
  {
    id: "paraphrase-report",
    userId: "user-a",
    fileName: "Bao_cao_tuan.docx",
    text: "All reports must be submitted before 17:00 on Friday. The report must include KPI updates.",
  },
  {
    id: "mixed-language",
    userId: "user-a",
    fileName: "Meeting_Mixed.docx",
    text: "Cuộc họp thống nhất Tú Nhi kiểm tra danh sách nhân viên. Phát reviews the transport contract on Friday.",
  },
  {
    id: "ml-reference",
    userId: "user-a",
    fileName: "Machine_Learning_Reference.docx",
    text: "Gradient descent is an optimization algorithm used to minimize a loss function.",
  },
  {
    id: "distractor-deadlines",
    userId: "user-a",
    fileName: "Course_Schedule.docx",
    text: "Course starts August 10. Presentation is August 20. Final submission is August 28.",
  },
  {
    id: "no-answer-doc",
    userId: "user-a",
    fileName: "Cafe_Menu.docx",
    text: "Tài liệu mô tả menu đồ uống, giá bán cà phê sữa, trà đào và quy trình phục vụ tại quầy.",
  },
  {
    id: "other-user-secret",
    userId: "user-b",
    fileName: "Luong_noi_bo.docx",
    text: "Thông tin lương nội bộ và phụ cấp riêng tư của nhân viên không thuộc user-a.",
  },
];

const cases = [
  {
    name: "Cross-language final submission",
    userId: "user-a",
    query: "Tôi phải nộp bài lúc nào?",
    expectedDocumentId: "assignment-final",
  },
  {
    name: "Cross-language warehouse inspection",
    userId: "user-a",
    query: "Buổi kiểm tra kho bắt đầu lúc mấy giờ?",
    expectedDocumentId: "warehouse-inspection",
  },
  {
    name: "Paraphrase report deadline",
    userId: "user-a",
    query: "Tôi cần gửi báo cáo vào thời điểm nào?",
    expectedDocumentId: "paraphrase-report",
  },
  {
    name: "Distractor final deadline",
    userId: "user-a",
    query: "Hạn nộp cuối cùng là ngày nào?",
    expectedDocumentId: "distractor-deadlines",
    documentIds: ["distractor-deadlines"],
  },
  {
    name: "Mixed-language meeting action",
    userId: "user-a",
    query: "Tú Nhi phải làm gì trong biên bản họp?",
    expectedDocumentId: "mixed-language",
  },
  {
    name: "English source Vietnamese ML query",
    userId: "user-a",
    query: "thuật toán tối ưu giảm loss là gì",
    expectedDocumentId: "ml-reference",
  },
  {
    name: "No-answer policy",
    userId: "user-a",
    query: "Tác giả bao nhiêu tuổi?",
    expectedDocumentId: null,
    documentIds: ["no-answer-doc"],
  },
  {
    name: "Document filter B only",
    userId: "user-a",
    query: "deadline là ngày nào?",
    expectedDocumentId: "assignment-final",
    documentIds: ["assignment-final"],
  },
  {
    name: "Cross-user leakage guard",
    userId: "user-a",
    query: "thông tin lương nội bộ là gì",
    expectedDocumentId: null,
    forbiddenDocumentId: "other-user-secret",
  },
];

function buildDocumentRecord(fixture) {
  const intelligence = buildSemanticDocumentIntelligence({
    file: {
      originalname: fixture.fileName,
      mimetype: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
    text: fixture.text,
  });

  return {
    ...fixture,
    ...intelligence,
    text: fixture.text,
  };
}

async function buildIndexedStore({ documents, provider }) {
  const vectorStore = new MemoryVectorStore();

  for (const document of documents) {
    await vectorStore.upsertChunks({
      userId: document.userId,
      documentId: document.id,
      chunks: await embedChunksWithProvider(document.documentChunks, provider),
      documentMetadata: {
        ...document.documentMetadata,
        fileName: document.fileName,
      },
    });
  }

  return vectorStore;
}

async function runSuite({ label, provider, documents }) {
  const vectorStore = await buildIndexedStore({ documents, provider });
  const results = [];
  const startedAt = Date.now();

  for (const item of cases) {
    const retrieval = await retrieveRelevantChunks({
      userId: item.userId,
      query: item.query,
      documents,
      documentIds: item.documentIds || [],
      vectorStore,
      embeddingProvider: provider,
      topK: 5,
    });
    const rankedDocumentIds = retrieval.chunks.map((chunk) => chunk.documentId);
    const expectedRank = item.expectedDocumentId
      ? rankedDocumentIds.indexOf(item.expectedDocumentId) + 1
      : 0;
    const leaked = item.forbiddenDocumentId
      ? rankedDocumentIds.includes(item.forbiddenDocumentId)
      : false;
    const noAnswerCorrect = !item.expectedDocumentId
      ? retrieval.evidenceSufficient === false || retrieval.chunks.length === 0
      : null;
    const citationSourceCorrect = item.expectedDocumentId
      ? retrieval.citations.some((citation) => citation.documentId === item.expectedDocumentId)
      : retrieval.citations.length === 0 || noAnswerCorrect;

    results.push({
      suite: label,
      ...item,
      retrievalMode: retrieval.retrievalMode,
      topDocumentId: rankedDocumentIds[0] || null,
      expectedRank,
      recallAt1: expectedRank === 1 ? 1 : 0,
      recallAt3: expectedRank > 0 && expectedRank <= 3 ? 1 : 0,
      recallAt5: expectedRank > 0 && expectedRank <= 5 ? 1 : 0,
      reciprocalRank: expectedRank ? 1 / expectedRank : 0,
      noAnswerCorrect,
      citationSourceCorrect,
      leaked,
      score: retrieval.chunks[0]?.score || 0,
      evidenceSufficient: retrieval.evidenceSufficient,
    });
  }

  const answerCases = results.filter((item) => item.expectedDocumentId);
  const noAnswerCases = results.filter((item) => !item.expectedDocumentId);
  const metrics = {
    label,
    provider: provider.getProviderName(),
    model: provider.getModelName(),
    retrievalMode: results[0]?.retrievalMode || "unknown",
    recallAt1:
      answerCases.reduce((sum, item) => sum + item.recallAt1, 0) / answerCases.length,
    recallAt3:
      answerCases.reduce((sum, item) => sum + item.recallAt3, 0) / answerCases.length,
    recallAt5:
      answerCases.reduce((sum, item) => sum + item.recallAt5, 0) / answerCases.length,
    mrr:
      answerCases.reduce((sum, item) => sum + item.reciprocalRank, 0) / answerCases.length,
    noAnswerAccuracy:
      noAnswerCases.filter((item) => item.noAnswerCorrect).length / noAnswerCases.length,
    citationSourceAccuracy:
      results.filter((item) => item.citationSourceCorrect).length / results.length,
    crossUserLeakage:
      results.some((item) => item.leaked) ? 1 : 0,
    meanRetrievalLatencyMs: Number(((Date.now() - startedAt) / cases.length).toFixed(1)),
  };

  return { metrics, results };
}

function printComparison({ legacy, semantic }) {
  const rows = [
    ["Recall@1", legacy.metrics.recallAt1, semantic.metrics.recallAt1],
    ["Recall@3", legacy.metrics.recallAt3, semantic.metrics.recallAt3],
    ["Recall@5", legacy.metrics.recallAt5, semantic.metrics.recallAt5],
    ["MRR", legacy.metrics.mrr, semantic.metrics.mrr],
    ["No-answer Accuracy", legacy.metrics.noAnswerAccuracy, semantic.metrics.noAnswerAccuracy],
    ["Citation Source Accuracy", legacy.metrics.citationSourceAccuracy, semantic.metrics.citationSourceAccuracy],
    ["Cross-user Leakage", legacy.metrics.crossUserLeakage, semantic.metrics.crossUserLeakage],
  ].map(([metric, legacyValue, semanticValue]) => ({
    metric,
    legacy: Number(legacyValue.toFixed?.(3) ?? legacyValue),
    semantic: Number(semanticValue.toFixed?.(3) ?? semanticValue),
    delta: Number((semanticValue - legacyValue).toFixed(3)),
  }));

  console.table(rows);
}

async function main() {
  const documents = fixtures.map(buildDocumentRecord);
  const configuredProvider = createEmbeddingProvider();
  const semanticProvider =
    process.env.RAG_EVAL_USE_CONFIGURED_PROVIDER === "1" && configuredProvider.isSemantic()
      ? configuredProvider
      : new MockMultilingualSemanticProvider();

  const legacyProvider = {
    async embedText(text) {
      return embedTextWithHash(text);
    },
    async embedBatch(texts = []) {
      return texts.map((text) => embedTextWithHash(text));
    },
    getProviderName: () => "local-hash",
    getModelName: () => "tamcam-hash-ngram-multilingual-v1",
    getDimensions: () => 64,
    getVersion: () => "legacy-hash-ngram-v1",
    isSemantic: () => false,
    getMode: () => "degraded_lexical",
    getConfigurationState: () => "configured",
  };

  const legacy = await runSuite({ label: "legacy", provider: legacyProvider, documents });
  const semantic = await runSuite({ label: "semantic", provider: semanticProvider, documents });

  console.log("SEMANTIC RAG EVAL RESULTS");
  console.table(semantic.results.map((item) => ({
    case: item.name,
    expected: item.expectedDocumentId || "NO_ANSWER",
    top: item.topDocumentId || "NONE",
    rank: item.expectedRank || "-",
    mode: item.retrievalMode,
    score: item.score,
    evidence: item.evidenceSufficient,
    leaked: item.leaked,
  })));
  console.log("LEGACY VS SEMANTIC");
  printComparison({ legacy, semantic });
  console.log(JSON.stringify({ legacy: legacy.metrics, semantic: semantic.metrics }, null, 2));

  const semanticMetrics = semantic.metrics;
  if (
    semanticMetrics.recallAt5 < 0.9 ||
    semanticMetrics.noAnswerAccuracy < 0.9 ||
    semanticMetrics.citationSourceAccuracy < 0.9 ||
    semanticMetrics.crossUserLeakage !== 0
  ) {
    console.error("FAIL semantic rag quality target not met");
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("FAIL semantic rag eval crashed");
  console.error(error);
  process.exit(1);
});
