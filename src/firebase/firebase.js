import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";
import { isWorkspaceInvitationEntry } from "../utils/workspacePrivacy";

const defaultFirebaseConfig = {
  apiKey: "AIzaSyAyYjhvlizi7WvdbPtSJfNdUB6RDazX_b0",
  authDomain: "tamcam---ai.firebaseapp.com",
  projectId: "tamcam---ai",
  storageBucket: "tamcam---ai.firebasestorage.app",
  messagingSenderId: "62259662959",
  appId: "1:62259662959:web:c0f3fc19ef07fa32ce7d9a",
  measurementId: "G-ZMJ4NMXHN1",
};

// A complete public SDK configuration permits isolated staging UI tests without
// changing the default production project or exposing backend credentials.
const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG_JSON
  ? JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG_JSON) : defaultFirebaseConfig;
for (const field of ['apiKey', 'authDomain', 'projectId', 'appId']) {
  if (!firebaseConfig[field]) throw new Error(`Missing Firebase public configuration: ${field}`);
}

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});
export const db = getFirestore(app);
export const storage = getStorage(app);

const privateInvitationEntry = isWorkspaceInvitationEntry(globalThis.location);
export const analyticsPromise = isSupported().then((supported) =>
  supported && firebaseConfig.measurementId && !privateInvitationEntry ? getAnalytics(app) : null
);

export default app;
