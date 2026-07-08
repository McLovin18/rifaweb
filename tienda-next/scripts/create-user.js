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

async function createUser(email, password, displayName) {
  try {
    console.log(`🔍 Verificando si el usuario ${email} ya existe...`);
    
    try {
      const existingUser = await admin.auth().getUserByEmail(email);
      console.log(`⚠️  El usuario ${email} ya existe con UID: ${existingUser.uid}`);
      console.log(`💡 Puedes usar el script set-admin.js para establecer el rol de admin.`);
      return existingUser.uid;
    } catch (error) {
      if (error.code !== 'auth/user-not-found') {
        throw error;
      }
    }
    
    console.log(`📝 Creando usuario: ${email}`);
    
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
      displayName: displayName,
      emailVerified: true, // Verificación de correo deshabilitada
    });
    
    console.log(`✅ Usuario creado exitosamente:`);
    console.log(`   UID: ${userRecord.uid}`);
    console.log(`   Email: ${userRecord.email}`);
    console.log(`   Nombre: ${userRecord.displayName}`);
    
    console.log(`\n⚠️  IMPORTANTE: El usuario aún no tiene rol de admin.`);
    console.log(`💡 Ejecuta: node scripts/set-admin.js ${email}`);
    
    return userRecord.uid;
    
  } catch (error) {
    console.error(`❌ Error al crear usuario:`, error);
    process.exit(1);
  }
}

// Ejecutar el script
const email = process.argv[2] || 'hectorcobea03@gmail.com';
const password = process.argv[3] || 'Admin123456';
const displayName = process.argv[4] || 'Hector Admin';

createUser(email, password, displayName);