import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// `server-only` (usado por src/lib/firebase/admin.ts, src/lib/push/*,
// y las rutas API que las importan) siempre lanza al importarse fuera
// del build de Next.js — ahí un alias del bundler la reemplaza por un
// no-op para código server; Vitest no tiene ese alias. Se neutraliza
// acá, una sola vez, para poder probar módulos server-only con mocks
// del SDK real en vez de mockear TODO el módulo bajo prueba.
vi.mock("server-only", () => ({}));

afterEach(() => {
  cleanup();
});

// jsdom's localStorage throws/breaks under some sandboxed origins
// (about:blank, missing --localstorage-file). src/db/envelope.ts and
// src/features/auth/auth-context.tsx depend on a real Storage — give
// tests an in-memory one instead of fighting jsdom's origin rules.
if (typeof window !== "undefined" && typeof window.localStorage?.getItem !== "function") {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(window, "localStorage", {
    value: memoryStorage,
    writable: true,
    configurable: true,
  });
}

// jsdom does not implement matchMedia; SAMMY relies on it for dark mode and
// prefers-reduced-motion detection, so tests get a permissive stub.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}
