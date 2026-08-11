import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * Config separada para `tests/security/*` (reglas de Firestore/Storage
 * contra el Firebase Emulator, M11). Entorno `node` en vez de `jsdom`
 * — el SDK de Firebase para Node no necesita (ni quiere) los stubs de
 * `src/test/setup.ts` (localStorage falso, fake-indexeddb) que sí usan
 * los tests de la app. Ver `tests/security/firestore.rules.test.ts`
 * para por qué estos tests se saltan solos sin el emulador corriendo.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/security/**/*.{test,spec}.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
