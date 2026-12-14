// Explicit local test bootstrap. Production never imports this file.
// A real RSA signature is checked by the actual Firebase verifier; only the
// certificate endpoint is synthetic. No provider or cloud credentials exist.
import http from "node:http";
if (process.env.NODE_ENV !== "test" || process.env.FIREBASE_PROJECT_ID !== "demo-tamcam-stabilization") throw new Error("Test bootstrap requires the synthetic demo project");
const publicKey = process.env.TAMCAM_TEST_PUBLIC_CERT;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = String(input);
  if (url === "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com") {
    return { ok: true, headers: new Headers({ "cache-control": "max-age=60" }), json: async () => ({ "stabilization-fixture": publicKey }) };
  }
  const parsed = new URL(url);
  if (!["127.0.0.1", "localhost"].includes(parsed.hostname)) throw new Error("Outbound network forbidden in server HTTP fixture");
  return realFetch(input, options);
};
// Only report nonsecret server properties, never a token or document payload.
const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (event, ...args) {
  if (event === "listening" && process.connected) process.send({ type: "server-ready", port: this.address().port,
    requestTimeout: this.requestTimeout, headersTimeout: this.headersTimeout });
  return emit.call(this, event, ...args);
};
