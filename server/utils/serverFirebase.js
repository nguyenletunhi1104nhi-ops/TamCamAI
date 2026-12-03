import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

let appInstance = null;
let dbInstance = null;

function getServiceAccountFromEnv() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
    return JSON.parse(
      Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8")
    );
  }

  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return {
      projectId:
        process.env.FIREBASE_PROJECT_ID ||
        process.env.VITE_FIREBASE_PROJECT_ID ||
        "tamcam---ai",
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

export function getFirebaseAdminApp() {
  if (appInstance) {
    return appInstance;
  }

  const apps = getApps();

  if (apps.length > 0) {
    appInstance = apps[0];
    return appInstance;
  }

  const serviceAccount = getServiceAccountFromEnv();

  if (serviceAccount) {
    appInstance = initializeApp({
      credential: cert(serviceAccount),
      projectId:
        serviceAccount.projectId ||
        process.env.FIREBASE_PROJECT_ID ||
        process.env.VITE_FIREBASE_PROJECT_ID,
    });
    return appInstance;
  }

  appInstance = initializeApp({
    projectId:
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      "tamcam---ai",
  });

  return appInstance;
}

export function getAdminFirestore() {
  if (dbInstance) {
    return dbInstance;
  }

  getFirebaseAdminApp();
  dbInstance = getFirestore();
  return dbInstance;
}

export function getAdminFieldValue() {
  return FieldValue;
}
