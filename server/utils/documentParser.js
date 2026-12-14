import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DOCUMENT_LIMITS, DocumentParseError, validateDocumentType } from "./documentLimits.js";

// Each parsing job gets a disposable process, no server credentials, bounded
// input/output and V8 heap. The heap limit is not a claim of an OS RSS quota.
export function createDocumentParser({ workerUrl = new URL("./documentParserWorker.js", import.meta.url),
  timeoutMs = DOCUMENT_LIMITS.timeoutMs, queueTimeoutMs = DOCUMENT_LIMITS.queueTimeoutMs,
  heapMb = DOCUMENT_LIMITS.heapMb, concurrency = DOCUMENT_LIMITS.concurrency,
  maxQueue = DOCUMENT_LIMITS.queue } = {}) {
  let active = 0;
  const queue = [];
  const runNext = () => {
    while (active < concurrency && queue.length) {
      const job = queue.shift();
      clearTimeout(job.queueTimer); job.signal?.removeEventListener("abort", job.cancelQueued);
      if (job.signal?.aborted) { job.reject(new DocumentParseError("DOCUMENT_CANCELLED")); continue; }
      active += 1;
      execute(job).then(job.resolve, job.reject).finally(() => { active -= 1; runNext(); });
    }
  };
  function execute(job) {
    return new Promise((resolve, reject) => {
      const env = { NODE_ENV: "production", ENABLE_SECONDARY_FORECAST: process.env.ENABLE_SECONDARY_FORECAST === "true" ? "true" : "false" };
      // Required for Windows runtime DLL lookup; never inherit provider keys,
      // ADC locations, Firebase config, NODE_OPTIONS or dotenv configuration.
      for (const key of ["SystemRoot", "WINDIR"]) if (process.env[key]) env[key] = process.env[key];
      let child;
      try {
        child = fork(fileURLToPath(workerUrl), [], { env, execArgv: [`--max-old-space-size=${heapMb}`],
          stdio: ["ignore", "ignore", "ignore", "ipc"], serialization: "advanced", windowsHide: true });
      } catch { reject(new DocumentParseError("DOCUMENT_WORKER")); return; }
      let result, failure, received = false, settled = false;
      const stop = code => {
        failure ||= new DocumentParseError(code);
        if (!child.killed) child.kill();
      };
      const cancel = () => stop("DOCUMENT_CANCELLED");
      const timer = setTimeout(() => stop("DOCUMENT_TIMEOUT"), timeoutMs);
      job.signal?.addEventListener("abort", cancel, { once: true });
      const finish = error => {
        if (settled) return; settled = true;
        clearTimeout(timer); job.signal?.removeEventListener("abort", cancel);
        if (failure || error) reject(failure || error);
        else resolve(result);
      };
      child.once("error", () => finish(new DocumentParseError("DOCUMENT_WORKER")));
      child.on("message", message => {
        if (received) { stop("DOCUMENT_WORKER"); return; }
        received = true;
        if (message?.ok !== true) { failure = new DocumentParseError(message?.code); return; }
        const value = message.result;
        try {
          if (typeof value?.text !== "string" || !Object.hasOwn(value, "dataInsights") ||
              Buffer.byteLength(value.text, "utf8") > DOCUMENT_LIMITS.textBytes ||
              Buffer.byteLength(JSON.stringify(value), "utf8") > DOCUMENT_LIMITS.resultBytes) stop("DOCUMENT_LIMIT");
          else result = value;
        } catch { stop("DOCUMENT_WORKER"); }
      });
      // Do not release the concurrency slot until the owned child really exits.
      child.once("exit", code => finish(code === 0 && received ? undefined : new DocumentParseError("DOCUMENT_WORKER")));
      if (job.signal?.aborted) cancel();
      else child.send({ file: job.file }, error => { if (error) stop("DOCUMENT_WORKER"); });
    });
  }
  return function parse(file, { signal } = {}) {
    validateDocumentType(file);
    if (!Buffer.isBuffer(file?.buffer) || !file.buffer.length) throw new DocumentParseError("DOCUMENT_INVALID");
    if (file.buffer.length > DOCUMENT_LIMITS.fileBytes) throw new DocumentParseError("DOCUMENT_LIMIT");
    if (signal?.aborted) return Promise.reject(new DocumentParseError("DOCUMENT_CANCELLED"));
    if (active >= concurrency && queue.length >= maxQueue) return Promise.reject(new DocumentParseError("DOCUMENT_BUSY"));
    return new Promise((resolve, reject) => {
      const job = { file: { originalname: file.originalname, mimetype: file.mimetype, buffer: file.buffer }, signal, resolve, reject };
      const remove = code => {
        const index = queue.indexOf(job);
        if (index < 0) return;
        queue.splice(index, 1); clearTimeout(job.queueTimer);
        signal?.removeEventListener("abort", job.cancelQueued);
        reject(new DocumentParseError(code));
      };
      job.cancelQueued = () => remove("DOCUMENT_CANCELLED");
      job.queueTimer = setTimeout(() => remove("DOCUMENT_BUSY"), queueTimeoutMs);
      signal?.addEventListener("abort", job.cancelQueued, { once: true });
      queue.push(job); runNext();
    });
  };
}

export const parseDocument = createDocumentParser();
