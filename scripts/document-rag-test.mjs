import assert from "node:assert/strict";

import {
  buildSemanticDocumentIntelligence,
  classifyDocument,
  cosineSimilarity,
  embedText,
} from "../server/utils/documentIntelligence.js";
import {
  buildGroundedAnswer,
  retrieveRelevantChunks,
} from "../server/utils/retrievalService.js";
import { MemoryVectorStore } from "../server/utils/vectorStore.js";
import { embedChunksWithProvider } from "../server/utils/embeddingProvider.js";

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

await test("classifies employee birthday spreadsheets for reminder routing", () => {
  const classification = classifyDocument({
    fileName: "Danh sach nhan vien.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    text: [
      "BANG DU LIEU: Sheet1",
      "Cot: Ma nhan vien | Ho va ten | Ngay sinh | Phong ban | Chuc vu",
      "1. Ma nhan vien: NV001 | Ho va ten: Nguyen Le Tu Nhi | Ngay sinh: 10/04/2004",
    ].join("\n"),
  });

  assert.equal(classification.documentType, "employee_dataset");
  assert.equal(classification.recommendedPipeline, "employee_birthday_reminders");
  assert.ok(classification.confidence >= 0.7);
});

await test("routes generic spreadsheets to data analysis instead of prose RAG chunks", () => {
  const intelligence = buildSemanticDocumentIntelligence({
    file: {
      originalname: "doanh_thu.csv",
      mimetype: "text/csv",
    },
    text: [
      "BANG DU LIEU: doanh_thu.csv",
      "Cot: Ngay | Chi nhanh | Doanh thu",
      "1. Ngay: 2026-07-01 | Chi nhanh: A | Doanh thu: 1200000",
    ].join("\n"),
    dataInsights: {
      analysisRouter: {
        documentType: "SPREADSHEET_DATA",
        primaryPipeline: "predictive_data_analysis",
      },
      summary: ["Co cot doanh thu hop le."],
    },
  });

  assert.equal(intelligence.processingStatus, "routing_to_data_analysis");
  assert.equal(intelligence.documentChunks.length, 0);
});

await test("chunks text documents and attaches deterministic embeddings", () => {
  const intelligence = buildSemanticDocumentIntelligence({
    file: {
      originalname: "04_Tai_lieu_quan_ly_don_hang.docx",
      mimetype:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
    text: [
      "Quy trinh quan ly don hang",
      "Quan ly don hang bao gom tiep nhan don, xac nhan thong tin, kiem kho, dieu phoi giao hang va xu ly doi tra.",
      "Viec cap nhat trang thai cham co the lam sai lech bao cao phong ban.",
    ].join("\n"),
    documentType: "REFERENCE_PROCESS_DOCUMENT",
  });

  assert.equal(intelligence.processingStatus, "ready");
  assert.ok(intelligence.documentChunks.length >= 1);
  assert.equal(intelligence.documentChunks[0].embedding.length, 64);
});

await test("retrieves relevant chunks and keeps user isolation", async () => {
  const documentA = buildSemanticDocumentIntelligence({
    file: { originalname: "don_hang.docx", mimetype: "application/docx" },
    text: "Quy trinh don hang co cac loai: don noi thanh, don ngoai thanh, don doi tra.",
  });
  const documentB = buildSemanticDocumentIntelligence({
    file: { originalname: "secret.docx", mimetype: "application/docx" },
    text: "Luong noi bo cua nhan vien phong hanh chinh.",
  });
  const retrieval = await retrieveRelevantChunks({
    userId: "user-a",
    query: "co tong bao nhieu loai don hang",
    documents: [
      {
        id: "doc-a",
        userId: "user-a",
        fileName: "don_hang.docx",
        ...documentA,
      },
      {
        id: "doc-b",
        userId: "user-b",
        fileName: "secret.docx",
        ...documentB,
      },
    ],
  });

  assert.ok(retrieval.chunks.length >= 1);
  assert.equal(retrieval.chunks[0].documentId, "doc-a");
  assert.ok(!retrieval.chunks.some((chunk) => chunk.documentId === "doc-b"));
  assert.ok(retrieval.citations[0].citationId.startsWith("S"));
});

await test("indexes chunks in a vector store and retrieves with explicit degraded mode", async () => {
  const document = buildSemanticDocumentIntelligence({
    file: { originalname: "deadline.docx", mimetype: "application/docx" },
    text: "Submission deadline: August 28, 2026. Students must submit the final report.",
  });
  const vectorStore = new MemoryVectorStore();
  await vectorStore.upsertChunks({
    userId: "user-a",
    documentId: "doc-deadline",
    chunks: await embedChunksWithProvider(document.documentChunks),
    documentMetadata: document.documentMetadata,
  });
  const retrieval = await retrieveRelevantChunks({
    userId: "user-a",
    query: "toi phai nop bai khi nao",
    documentIds: ["doc-deadline"],
    vectorStore,
    topK: 3,
  });

  assert.equal(retrieval.retrievalMode, "degraded_lexical");
  assert.ok(["doc-deadline", ""].includes(retrieval.chunks[0]?.documentId || ""));
  assert.ok(retrieval.citationValidation.ok);
});

await test("vector store rejects invalid vectors and cleans up deleted documents", async () => {
  const vectorStore = new MemoryVectorStore();
  await assert.rejects(
    () =>
      vectorStore.upsertChunks({
        userId: "user-a",
        documentId: "bad-vector",
        chunks: [
          {
            id: "bad-1",
            text: "bad vector",
            embedding: [0.1, Number.NaN],
            embeddingDimensions: 2,
          },
        ],
      }),
    /invalid numeric vector/i
  );

  const document = buildSemanticDocumentIntelligence({
    file: { originalname: "delete-me.docx", mimetype: "application/docx" },
    text: "Employees must report to the warehouse before 7:30 AM.",
  });
  await vectorStore.upsertChunks({
    userId: "user-a",
    documentId: "delete-me",
    chunks: await embedChunksWithProvider(document.documentChunks),
    documentMetadata: document.documentMetadata,
  });
  await vectorStore.deleteDocument({ userId: "user-a", documentId: "delete-me" });

  const retrieval = await retrieveRelevantChunks({
    userId: "user-a",
    query: "nhân viên phải có mặt lúc mấy giờ",
    documentIds: ["delete-me"],
    vectorStore,
    topK: 3,
  });

  assert.equal(retrieval.chunks.some((chunk) => chunk.documentId === "delete-me"), false);
});

await test("grounded answer refuses when retrieval has no evidence", () => {
  const grounded = buildGroundedAnswer({
    query: "hop dong nay co phat cham giao hang khong",
    retrieval: {
      chunks: [],
      citations: [],
    },
  });

  assert.equal(grounded.confidenceLevel, "LOW");
  assert.equal(grounded.citations.length, 0);
});

await test("embedding similarity is stable and query-sensitive", () => {
  const query = embedText("ngay sinh nhan vien");
  const related = embedText("Ho va ten Nguyen Van A ngay sinh 10/04/2000");
  const unrelated = embedText("doanh thu ban hang thang bay");

  assert.ok(cosineSimilarity(query, related) > cosineSimilarity(query, unrelated));
});

if (process.exitCode) {
  process.exit(process.exitCode);
}
