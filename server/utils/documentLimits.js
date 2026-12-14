import { inflateRawSync } from "node:zlib";

export const DOCUMENT_LIMITS = Object.freeze({
  fileBytes: 10 * 1024 * 1024,
  expandedBytes: 32 * 1024 * 1024,
  entryBytes: 8 * 1024 * 1024,
  zipEntries: 2048,
  textBytes: 512 * 1024,
  resultBytes: 2 * 1024 * 1024,
  sheets: 20, rows: 5000, columns: 100, cells: 250000,
  slides: 200, pdfPages: 200,
  timeoutMs: 15000, queueTimeoutMs: 15000, heapMb: 128,
  concurrency: 1, queue: 2,
  uploadConcurrency: 3, uploadTimeoutMs: 60000,
});
const messages = Object.freeze({
  DOCUMENT_TYPE: [415, "Định dạng tệp hoặc loại nội dung không được hỗ trợ."],
  DOCUMENT_INVALID: [422, "Tệp không hợp lệ, bị mã hóa hoặc không đọc được. Hãy kiểm tra và tải lại."],
  DOCUMENT_LIMIT: [413, "Tệp vượt giới hạn xử lý an toàn. Hãy chia nhỏ tài liệu, số trang hoặc bảng tính rồi thử lại."],
  DOCUMENT_TIMEOUT: [422, "Tệp mất quá nhiều thời gian xử lý. Hãy chia nhỏ tài liệu rồi thử lại."],
  DOCUMENT_BUSY: [503, "Máy chủ đang xử lý tài liệu khác. Hãy thử lại sau ít giây."],
  DOCUMENT_CANCELLED: [499, "Yêu cầu xử lý tài liệu đã bị hủy."],
  DOCUMENT_WORKER: [503, "Chưa xử lý được tài liệu. Hãy thử lại hoặc dùng tệp nhỏ hơn."],
});
export class DocumentParseError extends Error {
  constructor(code = "DOCUMENT_INVALID") {
    const known = Object.hasOwn(messages, code) ? code : "DOCUMENT_INVALID";
    super(messages[known][1]); this.code = known; this.status = messages[known][0];
  }
}
export const plainExtensions = new Set(["txt", "md", "markdown", "json", "html", "htm", "rtf", "log", "xml", "js", "jsx", "ts", "tsx", "css"]);
export const documentExtension = file => String(file?.originalname || "").split(".").at(-1).toLowerCase();
const mimeTypes = {
  pdf: ["application/pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  xls: ["application/vnd.ms-excel", "application/x-msexcel"],
  csv: ["text/csv", "text/plain", "application/csv", "application/vnd.ms-excel"],
};
export function validateDocumentType(file) {
  const extension = documentExtension(file);
  if (!plainExtensions.has(extension) && !Object.hasOwn(mimeTypes, extension)) throw new DocumentParseError("DOCUMENT_TYPE");
  const mime = String(file?.mimetype || "").split(";")[0].trim().toLowerCase();
  if (mime && mime !== "application/octet-stream") {
    const compatible = plainExtensions.has(extension)
      ? mime.startsWith("text/") || ["application/json", "application/xml", "application/javascript", "application/rtf"].includes(mime)
      : mimeTypes[extension].includes(mime);
    if (!compatible) throw new DocumentParseError("DOCUMENT_TYPE");
  }
  return extension;
}

// Inspect and actually inflate each ZIP entry with a hard output cap before
// passing the container to an Office parser. Central-directory claims alone
// are not a resource limit. This function executes only in the parser child.
export function validateOfficeZip(buffer, extension) {
  const invalid = () => { throw new DocumentParseError("DOCUMENT_INVALID"); };
  const limit = () => { throw new DocumentParseError("DOCUMENT_LIMIT"); };
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < Math.max(0, buffer.length - 65557) || eocd + 22 > buffer.length) invalid();
  if (buffer.readUInt16LE(eocd + 4) || buffer.readUInt16LE(eocd + 6)) invalid();
  const count = buffer.readUInt16LE(eocd + 10), directoryBytes = buffer.readUInt32LE(eocd + 12), start = buffer.readUInt32LE(eocd + 16);
  if (count !== buffer.readUInt16LE(eocd + 8) || start + directoryBytes > eocd || eocd + 22 + buffer.readUInt16LE(eocd + 20) !== buffer.length) invalid();
  if (count > DOCUMENT_LIMITS.zipEntries || count === 65535) limit();
  const names = new Set(); let offset = start, expanded = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > start + directoryBytes || buffer.readUInt32LE(offset) !== 0x02014b50) invalid();
    const flags = buffer.readUInt16LE(offset + 8), method = buffer.readUInt16LE(offset + 10);
    const compressed = buffer.readUInt32LE(offset + 20), size = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28), extra = buffer.readUInt16LE(offset + 30), comment = buffer.readUInt16LE(offset + 32), local = buffer.readUInt32LE(offset + 42);
    if (offset + 46 + nameLength + extra + comment > start + directoryBytes || flags & 1 || ![0, 8].includes(method)) invalid();
    if (size > DOCUMENT_LIMITS.entryBytes || (expanded += size) > DOCUMENT_LIMITS.expandedBytes) limit();
    const nameBytes = buffer.subarray(offset + 46, offset + 46 + nameLength), name = nameBytes.toString("utf8");
    if (names.has(name) || name.includes("\\") || name.startsWith("/") || name.split("/").includes("..")) invalid();
    names.add(name);
    if (local + 30 > start || buffer.readUInt32LE(local) !== 0x04034b50 || buffer.readUInt16LE(local + 8) !== method || buffer.readUInt16LE(local + 6) !== flags) invalid();
    const localName = buffer.readUInt16LE(local + 26), localExtra = buffer.readUInt16LE(local + 28), data = local + 30 + localName + localExtra;
    if (data + compressed > start || !buffer.subarray(local + 30, local + 30 + localName).equals(nameBytes)) invalid();
    let plain;
    try {
      const body = buffer.subarray(data, data + compressed);
      plain = method === 0 ? body : inflateRawSync(body, { maxOutputLength: DOCUMENT_LIMITS.entryBytes });
    } catch (error) {
      if (error.code === "ERR_BUFFER_TOO_LARGE") limit();
      invalid();
    }
    if (plain.length > DOCUMENT_LIMITS.entryBytes) limit();
    if (plain.length !== size) invalid();
    if (/\.xml$/i.test(name) && /<!\s*(DOCTYPE|ENTITY)\b/i.test(plain.toString("utf8"))) invalid();
    offset += 46 + nameLength + extra + comment;
  }
  if (offset !== start + directoryBytes) invalid();
  const required = extension === "docx" ? "word/document.xml" : extension === "xlsx" ? "xl/workbook.xml" : null;
  if (required && !names.has(required)) invalid();
  if (extension === "pptx" && ![...names].some(name => /^ppt\/slides\/slide\d+\.xml$/i.test(name))) invalid();
}

export function validateDocumentBytes(file) {
  const extension = validateDocumentType(file), buffer = file.buffer;
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new DocumentParseError("DOCUMENT_INVALID");
  if (buffer.length > DOCUMENT_LIMITS.fileBytes) throw new DocumentParseError("DOCUMENT_LIMIT");
  if (["docx", "xlsx", "pptx"].includes(extension)) validateOfficeZip(buffer, extension);
  if (extension === "pdf" && !buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) throw new DocumentParseError("DOCUMENT_INVALID");
  if (extension === "xls") {
    const ole = buffer.subarray(0, 8).equals(Buffer.from("d0cf11e0a1b11ae1", "hex"));
    const biff = buffer.length >= 4 && [0x0009, 0x0209, 0x0409, 0x0809].includes(buffer.readUInt16LE(0));
    if (!ole && !biff) throw new DocumentParseError("DOCUMENT_INVALID");
  }
  if ((plainExtensions.has(extension) || extension === "csv") && buffer.includes(0)) throw new DocumentParseError("DOCUMENT_INVALID");
  return extension;
}

export function validateSpreadsheet(workbook, XLSX) {
  if (workbook.SheetNames.length > DOCUMENT_LIMITS.sheets) throw new DocumentParseError("DOCUMENT_LIMIT");
  let cells = 0;
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name], ref = sheet?.["!fullref"] || sheet?.["!ref"];
    if (!ref) continue;
    const range = XLSX.utils.decode_range(ref);
    const rows = range.e.r + 1, columns = range.e.c + 1;
    if (!Number.isSafeInteger(rows) || !Number.isSafeInteger(columns) || rows < 1 || columns < 1 || rows > DOCUMENT_LIMITS.rows || columns > DOCUMENT_LIMITS.columns || (cells += rows * columns) > DOCUMENT_LIMITS.cells) throw new DocumentParseError("DOCUMENT_LIMIT");
  }
}
