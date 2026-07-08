import { getIdToken } from "@firebase/auth";
import { auth } from "./firebase";
import {
  isPersistableImageUrl,
} from "./landing-sections-utils";

export { isPersistableImageUrl };

export async function getFirebaseAdminClaim(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  const token = await getIdToken(user, true);
  const payload = JSON.parse(atob(token.split(".")[1]));
  return payload.admin === true;
}

/**
 * Verifica sesión Firebase + claim admin antes de escribir en Storage/Firestore.
 */
export async function ensureAdminFirebaseAuth() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error(
      "Tu sesión de Firebase expiró. Cierra sesión e inicia de nuevo en /login."
    );
  }

  await getIdToken(user, true);
  const isAdmin = await getFirebaseAdminClaim();

  if (!isAdmin) {
    throw new Error(
      "Tu usuario no tiene permisos de admin en Firebase. " +
        "Ejecuta: node scripts/set-admin.js tu@email.com — luego cierra sesión y vuelve a entrar."
    );
  }

  return user;
}
