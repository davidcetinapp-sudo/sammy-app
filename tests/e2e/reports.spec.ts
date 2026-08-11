import { test, expect } from "@playwright/test";

async function loadDemoData(page: import("@playwright/test").Page) {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: /Usar datos demo/ }).click();
  await expect(page).toHaveURL(/\/today$/);
}

// M10 — Reportes. Cada reporte se genera 100% en el dispositivo (jsPDF
// client-side) y se descarga como archivo real — Playwright captura el
// evento de descarga para confirmar que de verdad se produjo un PDF,
// no solo que el botón no lanzó una excepción.
test.describe("M10 — Reportes", () => {
  test("Health hub links to Reportes and lists the three report types", async ({
    page,
  }) => {
    await loadDemoData(page);
    await page.goto("/health");

    await page.getByRole("link", { name: "Reportes" }).click();
    await expect(page).toHaveURL(/\/health\/reports$/);

    await expect(page.getByText("Resumen para consulta")).toBeVisible();
    await expect(page.getByText("Crecimiento")).toBeVisible();
    await expect(page.getByText("Seguimiento")).toBeVisible();
  });

  test("downloads a real PDF for each report type", async ({ page }) => {
    await loadDemoData(page);
    await page.goto("/health/reports");

    for (const label of ["Resumen para consulta", "Crecimiento", "Seguimiento"]) {
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: `Descargar ${label}` }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/^sammy-.*\.pdf$/);
      const path = await download.path();
      expect(path).toBeTruthy();
    }
  });
});
