// Inicialización de Firebase Admin para el servidor (Server Components)
// firebase-admin tiene acceso completo y bypass las reglas de seguridad
import admin from "firebase-admin";

// Verificar si ya está inicializado
if (!admin.apps.length) {
  const serviceAccount = {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  };

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}

export const db = admin.firestore();
export const storage = admin.storage();