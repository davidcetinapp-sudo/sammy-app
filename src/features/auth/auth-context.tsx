"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { getFirebaseAuthOrNull } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";

/**
 * Sesión de SAMMY. Cuando Firebase está configurado, usa Firebase
 * Auth de verdad. Cuando no (desarrollo sin credenciales — sección 47
 * del master doc: "no bloquear la experiencia demo local"), cae a un
 * usuario local persistido en `localStorage`, con el mismo shape que
 * el resto de la app espera (`uid`, `displayName`).
 *
 * Este mismo `uid` local es el `createdBy` que graban los
 * repositorios de `src/db` (M2) mientras no exista backend real.
 */
export interface SammySession {
  uid: string;
  displayName: string | null;
  isLocalOnly: boolean;
}

interface AuthContextValue {
  session: SammySession | null;
  status: "loading" | "ready";
  isFirebaseBacked: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_USER_STORAGE_KEY = "sammy_local_user_id";

function getOrCreateLocalUserId(): string {
  if (typeof window === "undefined") return "local-ssr";
  const existing = window.localStorage.getItem(LOCAL_USER_STORAGE_KEY);
  if (existing) return existing;
  const generated = `local_${crypto.randomUUID()}`;
  window.localStorage.setItem(LOCAL_USER_STORAGE_KEY, generated);
  return generated;
}

function toSession(user: FirebaseUser): SammySession {
  return { uid: user.uid, displayName: user.displayName, isLocalOnly: false };
}

function localOnlySession(): SammySession {
  return { uid: getOrCreateLocalUserId(), displayName: null, isLocalOnly: true };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const firebaseBacked = isFirebaseConfigured();

  // Se resuelve de forma síncrona (no en un efecto) para no disparar
  // un setState inmediato al montar — react-hooks/set-state-in-effect.
  // Si Firebase está configurado, arranca "loading" y el efecto de
  // abajo solo hace setState dentro del callback de
  // onAuthStateChanged (async, disparado por Firebase), que sí es el
  // patrón correcto de "suscribirse a un sistema externo".
  const initialAuth = useMemo(() => {
    if (!firebaseBacked) return null;
    return getFirebaseAuthOrNull();
  }, [firebaseBacked]);

  const [session, setSession] = useState<SammySession | null>(() =>
    initialAuth ? null : localOnlySession(),
  );
  const [status, setStatus] = useState<"loading" | "ready">(
    initialAuth ? "loading" : "ready",
  );

  useEffect(() => {
    if (!initialAuth) return;

    const unsubscribe = onAuthStateChanged(initialAuth, (user) => {
      setSession(user ? toSession(user) : null);
      setStatus("ready");
    });

    return unsubscribe;
  }, [initialAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, status, isFirebaseBacked: firebaseBacked }),
    [session, status, firebaseBacked],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
