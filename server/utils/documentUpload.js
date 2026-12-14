import multer from "multer";
import { DOCUMENT_LIMITS, DocumentParseError, validateDocumentType } from "./documentLimits.js";

export function createDocumentUpload() {
  return multer({ storage: multer.memoryStorage(),
    limits: { fileSize: DOCUMENT_LIMITS.fileBytes, files: 1, fields: 8, parts: 10, fieldSize: 4096, fieldNameSize: 100 },
    fileFilter(_req, file, callback) {
      try { validateDocumentType(file); callback(null, true); }
      catch (error) { callback(error); }
    },
  });
}

// Reserve capacity before Multer starts buffering. Parser-only concurrency
// cannot bound the memory of simultaneous multipart uploads.
export function createDocumentAdmission({ maxConcurrent = DOCUMENT_LIMITS.uploadConcurrency } = {}) {
  let active = 0;
  return function admit(req, res, next) {
    if (active >= maxConcurrent) {
      const error = new DocumentParseError("DOCUMENT_BUSY");
      res.set("Retry-After", "2");
      return res.status(error.status).json({ success: false, errorKind: error.code, message: error.message });
    }
    active += 1; let released = false;
    const release = () => {
      if (released) return; released = true; active -= 1;
      req.off("aborted", release); res.off("finish", release); res.off("close", release);
    };
    req.once("aborted", release); res.once("finish", release); res.once("close", release);
    next();
  };
}

export function documentUploadError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof DocumentParseError) {
    if (error.status === 503) res.set("Retry-After", "2");
    return res.status(error.status).json({ success: false, errorKind: error.code, message: error.message });
  }
  if (error instanceof multer.MulterError) {
    const limit = error.code.startsWith("LIMIT_") && error.code !== "LIMIT_UNEXPECTED_FILE";
    return res.status(limit ? 413 : 400).json({ success: false, errorKind: limit ? "DOCUMENT_LIMIT" : "DOCUMENT_INVALID",
      message: error.code === "LIMIT_FILE_SIZE" ? "Kích thước tệp tối đa là 10 MB." : "Không tải được tệp. Hãy kiểm tra số lượng, kích thước và định dạng tệp." });
  }
  return next(error);
}
