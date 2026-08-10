"use client";

import { useEffect } from "react";

/**
 * Registra el service worker generado por Serwist (public/sw.js).
 * En desarrollo el plugin lo deshabilita (ver next.config.ts), así que
 * este componente no interfiere con Fast Refresh.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      // No-PHI: solo metadata técnica, nunca datos del bebé (docs/SECURITY.md).
      console.error("[sammy] service worker registration failed", error);
    });
  }, []);

  return null;
}
