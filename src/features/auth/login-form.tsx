"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type AuthError,
} from "firebase/auth";
import { getFirebaseAuthOrNull } from "@/lib/firebase/client";

/**
 * Inicio de sesión real con Firebase Auth (M8-P1-b) — solo se
 * monta cuando Firebase está configurado (`AuthGate` redirige aquí).
 * Correo/contraseña porque es el método que `docs/DEPLOYMENT.md` le
 * pide al usuario habilitar en Firebase Console; agregar otros
 * proveedores (Google, etc.) es una extensión futura, no un cambio
 * de esta pantalla.
 */
export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const auth = getFirebaseAuthOrNull();
    if (!auth || pending) return;
    setPending(true);
    setError(null);
    try {
      if (mode === "signUp") {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      router.replace("/");
    } catch (e) {
      setError(describeAuthError(e));
    } finally {
      setPending(false);
    }
  }

  const canSubmit = email.trim().length > 3 && password.length >= 6 && !pending;

  return (
    <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <Image
          src="/brand/sammy-app-icon-master.png"
          alt="SAMMY"
          width={72}
          height={72}
          priority
          className="rounded-3xl"
        />
        <h1 className="text-text-primary text-xl font-extrabold">
          {mode === "signUp" ? "Crea tu cuenta" : "Inicia sesión"}
        </h1>
        <p className="text-text-secondary max-w-xs text-sm">
          Tu familia tiene sincronización en la nube configurada — inicia sesión para
          seguir donde lo dejaste.
        </p>
      </div>

      <form
        className="flex w-full max-w-xs flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-text-primary text-sm font-semibold">Correo</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.com"
            className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-text-primary text-sm font-semibold">Contraseña</span>
          <input
            type="password"
            autoComplete={mode === "signUp" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          />
        </label>

        {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="rounded-pill bg-teal shadow-sammy mt-2 px-6 py-3 text-base font-bold text-white disabled:opacity-50"
        >
          {pending
            ? "Un momento…"
            : mode === "signUp"
              ? "Crear cuenta"
              : "Iniciar sesión"}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "signUp" ? "signIn" : "signUp");
            setError(null);
          }}
          className="text-teal text-sm font-semibold"
        >
          {mode === "signUp"
            ? "¿Ya tienes cuenta? Inicia sesión"
            : "¿Primera vez? Crea tu cuenta"}
        </button>
      </form>
    </main>
  );
}

export function describeAuthError(error: unknown): string {
  const code = (error as Partial<AuthError> | null)?.code;
  switch (code) {
    case "auth/email-already-in-use":
      return "Ya existe una cuenta con ese correo — intenta iniciar sesión.";
    case "auth/invalid-email":
      return "Ese correo no parece válido.";
    case "auth/weak-password":
      return "La contraseña necesita al menos 6 caracteres.";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Correo o contraseña incorrectos.";
    case "auth/user-not-found":
      return "No encontramos una cuenta con ese correo.";
    case "auth/too-many-requests":
      return "Demasiados intentos — espera un momento y vuelve a intentar.";
    default:
      return "No pudimos completar la solicitud. Intenta de nuevo.";
  }
}
