
import admin from "firebase-admin";

if (!admin.apps.length) {
  try {
    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n");
      
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
      });
    } else {
      // Si no hay variables de entorno, intentar usar la cuenta de servicio por defecto
      try {
        admin.initializeApp({
          credential: admin.credential.applicationDefault(),
        });
      } catch (e) {
        // Fallback a inicialización sin credenciales (para desarrollo local)
        admin.initializeApp();
      }
    }
  } catch (err) {
    console.error("[Firebase Admin] Initialization error:", err);
    // Intentar inicialización básica como fallback
    try {
      admin.initializeApp();
    } catch (e2) {
      console.error("[Firebase Admin] Fallback initialization also failed:", e2);
    }
  }
}

export const adminAuth = admin.auth();
export const db = admin.firestore();

export default admin;
