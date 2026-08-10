import { test, expect } from "@playwright/test";

/**
 * Smoke test de M0: valida que el pipeline E2E (build de producción +
 * server + Playwright) funciona de punta a punta. Ver
 * tests/e2e/onboarding-shell.spec.ts para el flujo real de M1.
 */
test("serves the PWA manifest with SAMMY branding", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);

  const manifest = await response.json();
  expect(manifest.name).toContain("SAMMY");
  expect(manifest.theme_color).toBe("#34b6b0");
});
