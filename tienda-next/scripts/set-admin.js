import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar variables de entorno
dotenv.config({ path: path.join(__dirname, '../.env.local') });

// Inicializar Firebase Admin
if (!admin.apps.length) {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
  
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: privateKey,
    }),
  });
}

async function setAdminRole(email) {
  try {
    console.log(`🔍 Buscando usuario con email: ${email}`);
    
    // Buscar usuario por email
    const userRecord = await admin.auth().getUserByEmail(email);
    console.log(`✅ Usuario encontrado: ${userRecord.uid}`);
    
    // Establecer custom claim de admin
    await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });
    console.log(`✅ Rol de admin establecido para ${email}`);
    
    // Verificar el cambio
    const updatedUser = await admin.auth().getUser(userRecord.uid);
    console.log(`🎯 Custom claims actualizados:`, updatedUser.customClaims);
    
    console.log(`\n✨ ¡${email} ahora es administrador!`);
    console.log(`📝 UID del usuario: ${userRecord.uid}`);
    
  } catch (error) {
    if (error.code === 'auth/user-not-found') {
      console.error(`❌ Error: No existe ningún usuario con el email ${email}`);
      console.log(`💡 Primero debes registrar este usuario en la aplicación.`);
    } else {
      console.error(`❌ Error:`, error);
    }
    process.exit(1);
  }
}

// Ejecutar el script
const email = process.argv[2] || 'hectorcobea03@gmail.com';
setAdminRole(email);