import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * Adapter de Firebase Admin — SOLO server-side (route handlers, server
 * actions). `import "server-only"` hace fallar el build si algo intenta
 * importar este módulo desde código de cliente (docs/SECURITY.md).
 *
 * Sin credenciales (`FIREBASE_ADMIN_*` en env) devuelve `null` en vez
 * de lanzar al importar el módulo, para no bloquear rutas que no
 * necesitan Admin durante desarrollo sin Firebase configurado.
 */

let cachedApp: App | null | undefined;

function getAdminApp(): App | null {
  if (cachedApp !== undefined) return cachedApp;

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    cachedApp = null;
    return null;
  }

  cachedApp =
    getApps().length > 0
      ? getApps()[0]!
      : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  return cachedApp;
}

export function getAdminAuthOrNull(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

export function getAdminFirestoreOrNull(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}

export function isFirebaseAdminConfigured(): boolean {
  return getAdminApp() !== null;
}
