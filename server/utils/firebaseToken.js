import crypto from "crypto";

const FIREBASE_CERT_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const DEFAULT_PROJECT_ID = "tamcam---ai";

let cachedCerts = null;
let certsExpireAt = 0;

function isExplicitlyTrue(value) {
  return String(value || "").toLowerCase() === "true";
}

function isExplicitlyFalse(value) {
  return String(value || "").toLowerCase() === "false";
}

function isProductionRuntime(env = process.env) {
  return (
    env.NODE_ENV === "production" ||
    isExplicitlyTrue(env.VERCEL) ||
    isExplicitlyTrue(env.RENDER) ||
    Boolean(env.RAILWAY_ENVIRONMENT) ||
    Boolean(env.K_SERVICE) ||
    Boolean(env.FIREBASE_CONFIG)
  );
}

export function shouldRequireFirebaseAuth(env = process.env) {
  if (isExplicitlyTrue(env.REQUIRE_FIREBASE_AUTH)) {
    return true;
  }

  if (isExplicitlyFalse(env.REQUIRE_FIREBASE_AUTH) && !isProductionRuntime(env)) {
    return false;
  }

  return isProductionRuntime(env);
}

function base64UrlDecode(value) {
  const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function parseJwt(token) {
  const [headerPart, payloadPart, signaturePart] = String(token || "").split(".");

  if (String(token || "").length > 16384 || String(token || "").split(".").length !== 3 || !headerPart || !payloadPart || !signaturePart) {
    throw new Error("invalid-token-format");
  }

  return {
    header: JSON.parse(base64UrlDecode(headerPart)),
    payload: JSON.parse(base64UrlDecode(payloadPart)),
    signedContent: `${headerPart}.${payloadPart}`,
    signature: signaturePart.replace(/-/g, "+").replace(/_/g, "/"),
  };
}

async function getFirebaseCerts() {
  const now = Date.now();

  if (cachedCerts && certsExpireAt > now) {
    return cachedCerts;
  }

  const response = await fetch(FIREBASE_CERT_URL, { signal: AbortSignal.timeout(5000), redirect: "error" });

  if (!response.ok) {
    throw new Error(`cert-fetch-failed:${response.status}`);
  }

  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 60 * 60 * 1000;

  cachedCerts = await response.json();
  certsExpireAt = now + maxAgeMs;
  return cachedCerts;
}

export function extractBearerToken(req) {
  const header = req.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

export function validateAuthenticatedUserPayload(authUser, payload = {}) {
  if (!authUser?.uid) {
    return {
      ok: false,
      errorKind: "auth-token-missing",
      message: "Missing authenticated Firebase user.",
    };
  }

  const payloadUserId = payload.userId || payload.uid || "";

  if (payloadUserId && payloadUserId !== authUser.uid) {
    return {
      ok: false,
      errorKind: "auth-user-mismatch",
      message: "Request userId does not match authenticated Firebase uid.",
      uid: authUser.uid,
    };
  }

  return {
    ok: true,
    uid: authUser.uid,
  };
}

export function validateFirebaseClaims(payload, projectId, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!Number.isFinite(payload.exp) || !Number.isFinite(payload.iat) || payload.exp <= nowSeconds || payload.iat > nowSeconds || payload.exp <= payload.iat) throw new Error("invalid-token-time");
  if (payload.auth_time != null && (!Number.isFinite(payload.auth_time) || payload.auth_time > nowSeconds)) throw new Error("invalid-auth-time");
  if (payload.aud !== projectId) throw new Error("token-audience-mismatch");
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("token-issuer-mismatch");
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) throw new Error("token-missing-subject");
}

export async function verifyFirebaseIdToken(idToken, options = {}) {
  const projectId =
    options.projectId ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    DEFAULT_PROJECT_ID;
  const { header, payload, signedContent, signature } = parseJwt(idToken);

  if (header.alg !== "RS256") {
    throw new Error("unsupported-token-algorithm");
  }

  if (!header.kid) {
    throw new Error("missing-token-kid");
  }

  const certs = await getFirebaseCerts();
  const cert = certs[header.kid];

  if (!cert) {
    throw new Error("unknown-token-kid");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(signedContent);
  verifier.end();

  const signatureIsValid = verifier.verify(cert, signature, "base64");

  if (!signatureIsValid) {
    throw new Error("invalid-token-signature");
  }

  validateFirebaseClaims(payload, projectId);

  return {
    uid: payload.sub,
    email: payload.email || "",
    claims: payload,
  };
}

export async function authenticateFirebaseRequest(req, res, next) {
  const token = extractBearerToken(req);
  const authRequired = shouldRequireFirebaseAuth();

  if (!token) {
    if (!authRequired) {
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Missing Firebase ID token.",
      errorKind: "auth-token-missing",
    });
  }

  try {
    req.authUser = await verifyFirebaseIdToken(token);
    const userPayloadCheck = validateAuthenticatedUserPayload(req.authUser, {
      userId: req.body?.userId || req.query?.userId || "",
    });

    if (!userPayloadCheck.ok) {
      return res.status(403).json({
        success: false,
        message: userPayloadCheck.message,
        errorKind: userPayloadCheck.errorKind,
      });
    }

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid Firebase ID token.",
      errorKind: "auth-token-invalid",
      details: error?.message || "token-verification-failed",
    });
  }
}

export async function requireFirebaseRequest(req, res, next) {
  const token = extractBearerToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      ok: false,
      status: "auth_required",
      message: "Missing Firebase ID token.",
      errorKind: "auth-token-missing",
    });
  }

  try {
    req.authUser = await verifyFirebaseIdToken(token);
    const userPayloadCheck = validateAuthenticatedUserPayload(req.authUser, {
      userId: req.body?.userId || req.query?.userId || "",
    });

    if (!userPayloadCheck.ok) {
      return res.status(403).json({
        success: false,
        ok: false,
        status: "forbidden",
        message: userPayloadCheck.message,
        errorKind: userPayloadCheck.errorKind,
      });
    }

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      ok: false,
      status: "auth_invalid",
      message: "Invalid Firebase ID token.",
      errorKind: "auth-token-invalid",
      details: error?.message || "token-verification-failed",
    });
  }
}
