import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from "firebase/firestore";

interface FirebasePublicConfig {
  apiKey: string | undefined;
  authDomain: string | undefined;
  projectId: string | undefined;
  storageBucket: string | undefined;
  messagingSenderId: string | undefined;
  appId: string | undefined;
  databaseId: string | undefined;
}

function readFirebaseConfig(): FirebasePublicConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    databaseId: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

/**
 * Returns true only when all mandatory Firebase client keys are present.
 * Never throws when .env.local is empty.
 */
export function isFirebaseConfigured(): boolean {
  const cfg = readFirebaseConfig();
  return Boolean(
    cfg.apiKey?.trim() &&
      cfg.authDomain?.trim() &&
      cfg.projectId?.trim() &&
      cfg.appId?.trim(),
  );
}

/**
 * Safe lazy singleton FirebaseApp getter. Returns null when unconfigured.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) {
    return null;
  }
  if (cachedApp) {
    return cachedApp;
  }
  const existing = getApps()[0];
  if (existing) {
    cachedApp = existing;
    return cachedApp;
  }

  const cfg = readFirebaseConfig();
  try {
    cachedApp = initializeApp({
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket,
      messagingSenderId: cfg.messagingSenderId,
      appId: cfg.appId,
    });
    return cachedApp;
  } catch {
    return null;
  }
}

/**
 * Safe lazy singleton Firestore getter. Returns null when unconfigured.
 * Supports both default and named Firestore databases (e.g. Starter Tier).
 */
export function getFirebaseDb(): Firestore | null {
  if (cachedDb) {
    return cachedDb;
  }
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  const databaseId = readFirebaseConfig().databaseId?.trim() || undefined;
  try {
    cachedDb = databaseId
      ? initializeFirestore(app, { ignoreUndefinedProperties: true }, databaseId)
      : initializeFirestore(app, { ignoreUndefinedProperties: true });
    return cachedDb;
  } catch {
    try {
      cachedDb = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
      return cachedDb;
    } catch {
      return null;
    }
  }
}

/**
 * Safe lazy singleton Firebase Auth getter. Returns null when unconfigured.
 */
export function getFirebaseAuth(): Auth | null {
  if (cachedAuth) {
    return cachedAuth;
  }
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  try {
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}
