import { test, expect } from "@playwright/test";

async function completeOnboarding(page: import("@playwright/test").Page) {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.getByPlaceholder("Samuel").fill("Samuel");
  await page.getByLabel("Fecha de nacimiento").fill("2026-04-10");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Entendido" }).click();
  await page.getByRole("button", { name: "Empezar a usar SAMMY" }).click();
  await expect(page).toHaveURL(/\/today$/);
}

/**
 * M9-P1 (sección 39 del master doc: "ACOMPAÑANTE / GAMIFICACIÓN").
 * Confirma el flujo real de punta a punta: registrar algo desbloquea
 * "Primer registro" de verdad (no un mock), visible tanto en el
 * resumen de `/profile` como en el detalle de `/companion`.
 */
test("registering the first event unlocks the 'Primer registro' achievement", async ({
  page,
}) => {
  await completeOnboarding(page);

  await page.goto("/profile");
  await expect(page.getByText("Tu compañero")).toBeVisible();
  // Antes de registrar nada, "Todo al día" tampoco cuenta como logro
  // (exige actividad > 0) — el resumen debe arrancar en 0 logros.
  await expect(page.getByText("Nivel 1 · 0 logros")).toBeVisible();

  await page.goto("/register/diaper");
  await page.getByRole("button", { name: "Mojado" }).click();
  await expect(page.getByText("Pañal registrado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  await page.goto("/profile");
  await expect(page.getByText("Nivel 1 · 1 logro")).toBeVisible();

  await page.getByRole("link", { name: /Tu compañero/ }).click();
  await expect(page).toHaveURL(/\/companion$/);
  // Desbloqueado: la tarjeta muestra la mascota de celebración (una
  // imagen real), no el candado.
  const firstEntryCard = page.getByText("Primer registro").locator("..");
  await expect(firstEntryCard.locator("img")).toHaveCount(1);
  // "Gran explorador" todavía no se desbloqueó con un solo registro —
  // sigue mostrando el candado, sin ninguna imagen.
  const explorerCard = page.getByText("Gran explorador").locator("..");
  await expect(explorerCard.locator("img")).toHaveCount(0);
});
