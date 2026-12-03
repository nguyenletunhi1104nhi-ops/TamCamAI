import crypto from "crypto";

const DEFAULT_MAX_CHUNKS = 48;
const DEFAULT_VECTOR_SIZE = 64;
const DOCUMENT_VERSION = "p3-semantic-rag-v1";

const TYPE_DEFINITIONS = [
  {
    type: "employee_dataset",
    pipeline: "employee_birthday_reminders",
    signals: ["nhan vien", "ma nhan vien", "ngay sinh", "phong ban", "chuc vu"],
  },
  {
    type: "kpi_dataset",
    pipeline: "data_analysis",
    signals: ["kpi", "chi tieu", "ty le hoan thanh", "hieu suat"],
  },
  {
    type: "sales_dataset",
    pipeline: "data_analysis",
    signals: ["doanh thu", "sales", "don hang", "san pham", "khach hang"],
  },
  {
    type: "spreadsheet_dataset",
    pipeline: "data_analysis",
    signals: ["bang du lieu", "tong so dong du lieu", "cot:"],
  },
  {
    type: "contract",
    pipeline: "contract_rag_review",
    signals: ["hop dong", "dieu khoan", "ben a", "ben b", "thanh toan", "hieu luc"],
  },
  {
    type: "meeting_notes",
    pipeline: "meeting_action_rag",
    signals: ["bien ban", "cuoc hop", "noi dung hop", "ket luan", "nguoi phu trach"],
  },
  {
    type: "announcement",
    pipeline: "announcement_action_rag",
    signals: ["thong bao", "yeu cau", "han chot", "deadline", "gui ve"],
  },
  {
    type: "assignment",
    pipeline: "assignment_study_rag",
    signals: ["bai tap", "assignment", "nop bai", "de bai", "yeu cau bai"],
  },
  {
    type: "report",
    pipeline: "report_rag",
    signals: ["bao cao", "tong quan", "ket qua", "nhan xet", "phan tich"],
  },
  {
    type: "reference_material",
    pipeline: "reference_rag",
    signals: ["khai niem", "ly thuyet", "quy trinh", "huong dan", "tai lieu tham khao"],
  },
];

const ACTION_SIGNALS = [
  "phai",
  "can",
  "yeu cau",
  "deadline",
  "han chot",
  "nop",
  "gui",
  "hoan thanh",
  "cap nhat",
  "kiem tra",
  "bao cao",
  "phan cong",
];

function normalizeText(value) {
  return String(value || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function normalizeSearchText(value) {
  return normalizeText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9@\s:/._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hashText(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest("hex");
}

function getFileExtension(fileName = "") {
  return String(fileName).split(".").pop()?.toLowerCase() || "";
}

function looksLikeSpreadsheet(fileName, mimeType = "") {
  const ext = getFileExtension(fileName);
  return ["xlsx", "xls", "csv"].includes(ext) || /spreadsheet|csv|excel/i.test(mimeType);
}

function collectSignals(searchableText, signals) {
  return signals.filter((signal) => searchableText.includes(signal));
}

function scoreType(searchableText, definition) {
  const signals = collectSignals(searchableText, definition.signals);
  const densityBoost = signals.length >= 3 ? 0.18 : signals.length >= 2 ? 0.08 : 0;
  return {
    ...definition,
    matchedSignals: signals,
    score: Math.min(0.98, signals.length / Math.max(3, definition.signals.length) + densityBoost),
  };
}

export function classifyDocument({
  fileName = "",
  mimeType = "",
  text = "",
  analysisRouter = null,
  existingDocumentType = "",
} = {}) {
  const searchableText = normalizeSearchText(`${fileName}\n${text}`).slice(0, 120000);

  if (analysisRouter?.documentType === "EMPLOYEE_BIRTHDAY_LIST") {
    return {
      documentType: "employee_dataset",
      confidence: 0.94,
      signals: ["analysisRouter:EMPLOYEE_BIRTHDAY_LIST"],
      recommendedPipeline: "employee_birthday_reminders",
    };
  }

  if (looksLikeSpreadsheet(fileName, mimeType)) {
    const matched = TYPE_DEFINITIONS
      .filter((definition) => definition.type.endsWith("_dataset"))
      .map((definition) => scoreType(searchableText, definition))
      .sort((first, second) => second.score - first.score)[0];

    return {
      documentType: matched?.score >= 0.34 ? matched.type : "spreadsheet_dataset",
      confidence: matched?.score >= 0.34 ? matched.score : 0.72,
      signals: matched?.matchedSignals?.length ? matched.matchedSignals : ["spreadsheet_file"],
      recommendedPipeline: matched?.pipeline || "data_analysis",
    };
  }

  const scored = TYPE_DEFINITIONS
    .filter((definition) => !definition.type.endsWith("_dataset"))
    .map((definition) => scoreType(searchableText, definition))
    .sort((first, second) => second.score - first.score);
  const best = scored[0];

  if (best?.score >= 0.34) {
    return {
      documentType: best.type,
      confidence: Number(best.score.toFixed(2)),
      signals: best.matchedSignals,
      recommendedPipeline: best.pipeline,
    };
  }

  const normalizedExistingType = normalizeSearchText(existingDocumentType);

  if (normalizedExistingType.includes("study") || normalizedExistingType.includes("knowledge")) {
    return {
      documentType: "reference_material",
      confidence: 0.58,
      signals: [`legacy:${existingDocumentType}`],
      recommendedPipeline: "reference_rag",
    };
  }

  return {
    documentType: "unknown",
    confidence: 0.35,
    signals: [],
    recommendedPipeline: "general_rag",
  };
}

function splitIntoStructureBlocks(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const lines = normalized.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const blocks = [];
  let current = null;
  let sectionTitle = "";

  lines.forEach((line, index) => {
    const isHeading =
      line.length <= 90 &&
      (/^(\d+(\.\d+)*\.?|ch[uư]ong|ph[aầ]n|b[aà]i|m[uụ]c|đi[eề]u)\b/i.test(line) ||
        /^[A-Z0-9\s.:/-]{8,90}$/.test(line));

    if (isHeading) {
      sectionTitle = line;
      if (current) {
        blocks.push(current);
      }
      current = {
        heading: line,
        text: line,
        startLine: index + 1,
      };
      return;
    }

    if (!current) {
      current = {
        heading: sectionTitle,
        text: "",
        startLine: index + 1,
      };
    }

    const wouldBeLong = `${current.text}\n${line}`.length > 2200;
    if (wouldBeLong) {
      blocks.push(current);
      current = {
        heading: sectionTitle,
        text: line,
        startLine: index + 1,
      };
      return;
    }

    current.text = current.text ? `${current.text}\n${line}` : line;
  });

  if (current) {
    blocks.push(current);
  }

  return blocks.filter((block) => block.text.trim().length >= 20);
}

function splitLongBlock(block) {
  if (block.text.length <= 2200) {
    return [block];
  }

  const sentences = block.text
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const chunks = [];
  let current = "";

  sentences.forEach((sentence) => {
    if (current && `${current} ${sentence}`.length > 2200) {
      chunks.push({
        ...block,
        text: current,
      });
      current = sentence;
      return;
    }
    current = current ? `${current} ${sentence}` : sentence;
  });

  if (current) {
    chunks.push({
      ...block,
      text: current,
    });
  }

  return chunks;
}

function tokenizeForEmbedding(text) {
  const normalized = normalizeSearchText(text);
  const tokens = normalized.split(/\s+/).filter((token) => token.length >= 2);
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

export function embedText(text, options = {}) {
  const size = options.size || DEFAULT_VECTOR_SIZE;
  const vector = Array.from({ length: size }, () => 0);
  const tokens = tokenizeForEmbedding(text);

  tokens.forEach((token) => {
    const index = hashTokenToIndex(token, size);
    vector[index] += 1;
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
    dot += Number(firstVector[index] || 0) * Number(secondVector[index] || 0);
    firstMagnitude += Number(firstVector[index] || 0) ** 2;
    secondMagnitude += Number(secondVector[index] || 0) ** 2;
  }

  const denominator = Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude);
  return denominator ? dot / denominator : 0;
}

function estimateTokenCount(text) {
  return normalizeSearchText(text).split(/\s+/).filter(Boolean).length;
}

function buildChunkId(sourceHash, chunkIndex) {
  return `chunk_${sourceHash.slice(0, 16)}_${String(chunkIndex + 1).padStart(3, "0")}`;
}

export function chunkDocument({
  text = "",
  fileName = "",
  documentType = "unknown",
  sourceHash = "",
  maxChunks = DEFAULT_MAX_CHUNKS,
} = {}) {
  const blocks = splitIntoStructureBlocks(text).flatMap(splitLongBlock);
  const resolvedHash = sourceHash || hashText(`${fileName}\n${text}`);

  return blocks.slice(0, maxChunks).map((block, index) => {
    const chunkText = normalizeText(block.text);
    return {
      id: buildChunkId(resolvedHash, index),
      chunkIndex: index,
      text: chunkText,
      heading: block.heading || "",
      sectionTitle: block.heading || "",
      source: fileName,
      page: null,
      lineStart: block.startLine || null,
      tokenCount: estimateTokenCount(chunkText),
      documentType,
      embeddingProvider: "local-hash",
      embeddingModel: "tamcam-hash-ngram-multilingual-v1",
      embeddingVersion: DOCUMENT_VERSION,
      embeddingDimensions: DEFAULT_VECTOR_SIZE,
      embedding: embedText(`${block.heading || ""}\n${chunkText}`),
    };
  });
}

function extractKeyDetailsFromChunks(chunks) {
  return chunks
    .slice(0, 6)
    .map((chunk) => chunk.text.split(/\n+/)[0])
    .filter(Boolean)
    .slice(0, 5);
}

export function buildStructuredMetadata({
  fileName = "",
  fileType = "",
  text = "",
  classification,
  dataInsights = null,
  existingSummary = null,
} = {}) {
  const normalized = normalizeText(text);
  const lines = normalized.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const title =
    lines.find((line) => line.length >= 8 && line.length <= 120) ||
    fileName ||
    "Tài liệu";
  const isVietnamese = /[ăâêôơưđáàảãạéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/i.test(normalized);

  return {
    title,
    fileName,
    fileType,
    language: isVietnamese ? "vi" : "unknown",
    textLength: normalized.length,
    sourceHash: hashText(`${fileName}\n${normalized}`),
    documentType: classification?.documentType || "unknown",
    confidence: classification?.confidence || 0,
    recommendedPipeline: classification?.recommendedPipeline || "general_rag",
    summary:
      existingSummary?.overview ||
      (dataInsights?.summary || []).slice(0, 2).join(" ") ||
      lines.slice(0, 2).join(" ").slice(0, 500),
  };
}

export function buildTaskCandidatesFromEvidence({
  text = "",
  tasks = [],
  classification,
  chunks = [],
} = {}) {
  const actionableTypes = new Set([
    "assignment",
    "announcement",
    "contract",
    "meeting_notes",
    "employee_dataset",
    "kpi_dataset",
    "sales_dataset",
    "spreadsheet_dataset",
    "report",
  ]);
  const searchable = normalizeSearchText(text);
  const hasActionSignal = ACTION_SIGNALS.some((signal) => searchable.includes(signal));

  if (!actionableTypes.has(classification?.documentType) && !hasActionSignal) {
    return [];
  }

  return (Array.isArray(tasks) ? tasks : [])
    .slice(0, 8)
    .map((task, index) => {
      const evidence = chunks.find((chunk) =>
        normalizeSearchText(chunk.text).includes(
          normalizeSearchText(task.title || task.description).split(/\s+/).slice(0, 3).join(" ")
        )
      ) || chunks[index] || null;

      return {
        ...task,
        confidence: evidence ? "MEDIUM" : "LOW",
        requiresConfirmation: true,
        sourceCitation: evidence
          ? {
              chunkId: evidence.id,
              fileName: evidence.source,
              heading: evidence.heading,
              page: evidence.page,
            }
          : null,
      };
    });
}

export function buildSemanticDocumentIntelligence({
  file = null,
  text = "",
  documentType = "",
  existingIntelligence = null,
  tasks = [],
  dataInsights = null,
  analysisRouter = null,
} = {}) {
  const fileName = file?.name || file?.originalname || "";
  const fileType = file?.type || file?.mimetype || "";
  const classification = classifyDocument({
    fileName,
    mimeType: fileType,
    text,
    analysisRouter,
    existingDocumentType: documentType,
  });
  const metadata = buildStructuredMetadata({
    fileName,
    fileType,
    text,
    classification,
    dataInsights,
    existingSummary: existingIntelligence?.documentSummary,
  });
  const isDataset = classification.recommendedPipeline === "data_analysis";
  const documentChunks = isDataset
    ? []
    : chunkDocument({
        text,
        fileName,
        documentType: classification.documentType,
        sourceHash: metadata.sourceHash,
      });
  const taskCandidates = buildTaskCandidatesFromEvidence({
    text,
    tasks,
    classification,
    chunks: documentChunks,
  });

  return {
    processingVersion: DOCUMENT_VERSION,
    processingStatus: isDataset ? "routing_to_data_analysis" : "ready",
    documentClassification: classification,
    documentMetadata: {
      ...metadata,
      chunkCount: documentChunks.length,
      keyDetails: extractKeyDetailsFromChunks(documentChunks),
    },
    documentChunks,
    taskCandidates,
  };
}
