import path from "node:path";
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

async function uploadDocument(
  page: import("@playwright/test").Page,
  fixtureName: string,
) {
  await page.goto("/health/documents/new");
  await page
    .locator('input[type="file"]')
    .setInputFiles(path.join(__dirname, "..", "fixtures", fixtureName));
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page).toHaveURL(/\/health\/documents$/);
}

// M6 — IA médica asistiva. Sin GEMINI_API_KEY en este entorno de test,
// ai-service.ts cae automáticamente al proveedor mock (ADR-010): estos
// tests ejercitan el flujo real Documento → IA → Confirmación humana →
// Registro de punta a punta, sin ningún llamado de red externo.
test.describe("M6 — revisión y confirmación de extracción de IA", () => {
  test("processes a document, requires explicit confirmation, and registers only the accepted items", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await uploadDocument(page, "sample-prescription.txt");

    await page.getByText("sample-prescription.txt").click();
    await expect(page).toHaveURL(/\/health\/documents\/.+/);

    await page.getByRole("button", { name: "Procesar con IA" }).click();

    // El medicamento aparece pero NADA se registra todavía — el botón
    // de confirmar debe reflejar que no hay nada seleccionado aún.
    await expect(page.getByText(/Medicamentos \(1\)/)).toBeVisible();
    const confirmButton = page.getByRole("button", { name: /^Confirmar/ });
    await expect(confirmButton).toBeDisabled();

    // Acepta solo el medicamento — el examen y el seguimiento quedan sin marcar.
    // El nombre vive en el `value` de un <input>, no en texto renderizado,
    // así que se ubica la tarjeta subiendo desde ese input.
    const medicationCard = page
      .locator('input[value="Amoxicilina"]')
      .locator("xpath=ancestor::li[1]");
    await medicationCard.getByRole("checkbox").check();

    await expect(confirmButton).toBeEnabled();
    await confirmButton.click();

    await expect(page.getByText("Confirmado.")).toBeVisible();

    // Trazabilidad: el tratamiento creado debe aparecer en Tratamientos.
    await page.goto("/health/treatments");
    await expect(page.getByText("Amoxicilina", { exact: true })).toBeVisible();

    // Lo no marcado (el examen) nunca se creó.
    await page.goto("/health/exams");
    await expect(page.getByText("Hemograma")).not.toBeVisible();
  });

  test("adversarial: a non-medical document extracts nothing and confirming stays disabled", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await uploadDocument(page, "sample-order.pdf"); // texto no médico, ver fixture

    await page.getByText("sample-order.pdf").click();
    await page.getByRole("button", { name: "Procesar con IA" }).click();

    await expect(page.getByText(/Medicamentos \(0\)/)).toBeVisible();
    await expect(page.getByText(/Exámenes mencionados \(0\)/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Confirmar/ })).toBeDisabled();
  });
});
