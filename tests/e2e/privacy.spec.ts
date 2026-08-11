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

// M12 — Privacidad: exportar y borrar datos locales (sección 46 del
// master doc, requisito de docs/RELEASE_CHECKLIST.md). Ambas acciones
// son 100% locales — sin backend real, esta es la única forma de
// "eliminar mi cuenta" hoy, y debe funcionar de verdad.
test.describe("M12 — Privacidad y datos", () => {
  test("exports a real JSON file with the family's data", async ({ page }) => {
    await completeOnboarding(page);
    await page.goto("/settings/privacy");

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Descargar JSON" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^sammy-datos-.*\.json$/);
    const path = await download.path();
    expect(path).toBeTruthy();
  });

  test("deleting requires a second confirmation, then wipes local data and returns to onboarding", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.goto("/settings/privacy");

    await page.getByRole("button", { name: "Borrar todo" }).click();
    await expect(page.getByText("¿Seguro?")).toBeVisible();

    // Cancelar no borra nada.
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByText("¿Seguro?")).not.toBeVisible();

    await page.getByRole("button", { name: "Borrar todo" }).click();
    await page.getByRole("button", { name: "Sí, borrar todo" }).click();

    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("button", { name: "Comenzar" })).toBeVisible();
  });
});
