// Inicialización de Firebase para el cliente (navegador)
import { initializeApp, getApps, getApp } from "@firebase/app";

import { getAuth } from "@firebase/auth";
import { getFirestore } from "@firebase/firestore";
import { getStorage } from "@firebase/storage";

/** Corrige buckets mal pegados, ej. "proj.firebasestorage.appproj.firebasestorage.app" */
function normalizeStorageBucket(raw?: string, projectId?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return projectId ? `${projectId}.firebasestorage.app` : undefined;
  }
  const match = trimmed.match(/^([a-z0-9-]+)\.firebasestorage\.app/i);
  if (match) return `${match[1]}.firebasestorage.app`;
  return trimmed;
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId,
  storageBucket: normalizeStorageBucket(
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    projectId
  ),
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Solo inicializa si no hay apps

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
