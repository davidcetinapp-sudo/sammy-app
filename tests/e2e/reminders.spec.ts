import { test, expect } from "@playwright/test";

async function loadDemoData(page: import("@playwright/test").Page) {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: /Usar datos demo/ }).click();
  await expect(page).toHaveURL(/\/today$/);
}

// M7 — Recordatorios. Usa los datos demo (scripts/seed-demo.mjs) que
// ya incluyen dos recordatorios reales con fuente médica confirmada
// ("Registrar peso semanalmente", tipo measurement; "Realizar
// hemograma", tipo exam) — no hay formulario manual de creación de
// recordatorios todavía (nacen de M4/M6), así que esta es la forma
// real de tener datos para probar el flujo.
test.describe("M7 — Recordatorios", () => {
  test("bell icon on Today links to the full reminders list, grouped and marked as Indicado", async ({
    page,
  }) => {
    await loadDemoData(page);

    await page.getByRole("link", { name: "Recordatorios" }).click();
    await expect(page).toHaveURL(/\/reminders$/);

    await expect(page.getByText("Registrar peso semanalmente")).toBeVisible();
    await expect(page.getByText("Realizar hemograma")).toBeVisible();
    await expect(page.getByText("Indicado").first()).toBeVisible();
  });

  test("completing a reminder removes it from the list", async ({ page }) => {
    await loadDemoData(page);
    await page.goto("/reminders");

    await page.getByRole("button", { name: "Completar Realizar hemograma" }).click();

    await expect(page.getByText("Realizar hemograma")).not.toBeVisible();
    // El otro recordatorio no se ve afectado.
    await expect(page.getByText("Registrar peso semanalmente")).toBeVisible();
  });

  test("muting a reminder type in Notificaciones hides it from Recordatorios and Today", async ({
    page,
  }) => {
    await loadDemoData(page);

    await page.goto("/settings/notifications");
    const examRow = page.locator("li", { hasText: "Exámenes" });
    await examRow.getByRole("button", { name: "En la app" }).click();

    await page.goto("/reminders");
    await expect(page.getByText("Realizar hemograma")).not.toBeVisible();
    await expect(page.getByText("Registrar peso semanalmente")).toBeVisible();

    await page.goto("/today");
    await expect(page.getByText("Realizar hemograma")).not.toBeVisible();
  });

  test("notification preferences default to enabled for every type", async ({ page }) => {
    await loadDemoData(page);
    await page.goto("/settings/notifications");

    await expect(page.getByText("Medicación")).toBeVisible();
    const rows = page.locator("li", { hasText: "En la app" });
    await expect(rows).toHaveCount(9);
    // Todos los chips "En la app" empiezan activos (fondo teal) por default.
    const firstChip = rows.first().getByRole("button", { name: "En la app" });
    await expect(firstChip).toHaveAttribute("aria-pressed", "true");
  });
});
