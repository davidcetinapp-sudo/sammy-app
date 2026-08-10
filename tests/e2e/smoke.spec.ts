import { test, expect } from "@playwright/test";

/**
 * Smoke test de M0: valida que el pipeline E2E (build de producción +
 * server + Playwright) funciona de punta a punta. Los flujos reales
 * (onboarding, registrar sueño, etc. — sección 58 del master doc) se
 * agregan a medida que M1+ los implementa.
 */
test("serves the PWA manifest with SAMMY branding", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);

  const manifest = await response.json();
  expect(manifest.name).toContain("SAMMY");
  expect(manifest.theme_color).toBe("#34b6b0");
});

// El E2E de "/" → "/today" (shell + bottom nav) se agrega en M1, cuando
// /today deje de ser un stub. Ver docs/PROGRESS.md.
