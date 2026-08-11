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
 * M4-P1-a — superficie real de `buildDailySummary()`: las tres
 * categorías de procedencia (sección 3) en una sola pantalla.
 */
test("shows the three provenance sections after registering routine data", async ({
  page,
}) => {
  await completeOnboarding(page);

  await page.goto("/register/diaper");
  await page.getByRole("button", { name: "Mojado" }).click();
  await expect(page.getByText("Pañal registrado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  await page.goto("/today/summary");
  await expect(page.getByText("Registrado", { exact: true })).toBeVisible();
  await expect(page.getByText("Indicado", { exact: true })).toBeVisible();
  await expect(page.getByText("Estimado", { exact: true })).toBeVisible();
  await expect(page.getByText("Pañales")).toBeVisible();
  await expect(
    page.getByText("No hay indicaciones médicas pendientes hoy."),
  ).toBeVisible();
});

test("navigates to the daily summary from Today", async ({ page }) => {
  await completeOnboarding(page);

  await page.getByRole("link", { name: "Resumen →" }).click();
  await expect(page).toHaveURL(/\/today\/summary$/);
  await expect(page.getByRole("heading", { name: "Resumen del día" })).toBeVisible();
});
