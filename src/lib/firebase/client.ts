"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFirebaseClientConfig } from "./config";

/**
 * Adapter de Firebase (client SDK), inicializado de forma perezosa y
 * segura ante ausencia de configuración (sección 47 del master doc:
 * "no bloquear la experiencia demo local durante desarrollo").
 *
 * Uso: `const auth = getFirebaseAuthOrNull();` — quien llame decide
 * cómo degradar (ej. usar el AuthProvider mock de src/features/auth).
 */

let cachedApp: FirebaseApp | null | undefined;

function getFirebaseApp(): FirebaseApp | null {
  if (cachedApp !== undefined) return cachedApp;

  const config = getFirebaseClientConfig();
  if (!config) {
    cachedApp = null;
    return null;
  }

  cachedApp = getApps().length > 0 ? getApps()[0]! : initializeApp(config);
  return cachedApp;
}

export function getFirebaseAuthOrNull(): Auth | null {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getFirestoreOrNull(): Firestore | null {
  const app = getFirebaseApp();
  return app ? getFirestore(app) : null;
}
