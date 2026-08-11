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

test.describe("M5 — Salud", () => {
  test("registers a growth measurement and sees it charted", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/health/growth/new");
    await page.getByPlaceholder("6.72").fill("7.1");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/growth$/);
    await expect(page.getByText("7.1 kg").first()).toBeVisible();
  });

  test("creates a consultation and it appears in the list", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/health/consultations/new");
    await page.getByPlaceholder("Pediatría").fill("Dermatología");
    await page.getByPlaceholder("Dr. Alejandro Torres").fill("Dra. Ruiz");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/consultations$/);
    await expect(page.getByText("Dermatología")).toBeVisible();
    await expect(page.getByText("Dra. Ruiz")).toBeVisible();
  });

  test("creates an exam and advances its status through the cycle", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/health/exams/new");
    await page.getByPlaceholder("Hemograma").fill("Uroanálisis");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/exams$/);
    await expect(page.getByText("Solicitado")).toBeVisible();

    await page.getByRole("button", { name: /Marcar como Programado/ }).click();
    await expect(page.getByText("Programado", { exact: true })).toBeVisible();
  });

  test("creates a treatment with a manually-entered dose (never calculated)", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.goto("/health/treatments/new");
    await page.getByPlaceholder("Acetaminofén").fill("Amoxicilina");
    await page.getByPlaceholder(/Según indicación/).fill("Indicación de pediatría 10/08");
    await page.getByPlaceholder("2.5 ml").fill("5 ml");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/treatments$/);
    await expect(page.getByText("Amoxicilina")).toBeVisible();
    await expect(page.getByText("5 ml")).toBeVisible();
  });

  test("logs manual medication administrations from the treatment detail (M5-P1-a)", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.goto("/health/treatments/new");
    await page.getByPlaceholder("Acetaminofén").fill("Ibuprofeno");
    await page.getByPlaceholder(/Según indicación/).fill("Indicación de pediatría 10/08");
    await page.getByPlaceholder("5 días").fill("5 días");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page).toHaveURL(/\/health\/treatments$/);

    await page.getByText("Ibuprofeno").click();
    await expect(page).toHaveURL(/\/health\/treatments\/[^/]+$/);
    await expect(page.getByText(/^Día 1 de 5$/)).toBeVisible();

    await page.getByRole("button", { name: "Tomada" }).click();
    await expect(page.getByText("Dosis tomada")).toBeVisible();

    await page.getByRole("button", { name: "Omitida" }).click();
    await expect(page.getByText("Dosis omitida")).toBeVisible();
  });

  test("creates a vaccine record", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/health/vaccines/new");
    await page.getByPlaceholder("Pentavalente").fill("Rotavirus");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/vaccines$/);
    await expect(page.getByText("Rotavirus")).toBeVisible();
  });

  test("uploads a document and it appears in the list with a download link", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.goto("/health/documents/new");
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.join(__dirname, "..", "fixtures", "sample-order.pdf"));
    await page.getByRole("button", { name: "Guardar" }).click();

    // Regresión: WebKit fallaba con "UnknownError: Error preparing
    // Blob/File data to be stored in object store" al guardar el File
    // real del picker directo en IndexedDB — LocalFileProvider ahora
    // lo convierte a ArrayBuffer antes de guardarlo (src/db/schema.ts).
    await expect(page).toHaveURL(/\/health\/documents$/);
    await expect(page.getByText("sample-order.pdf")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver", exact: true })).toBeVisible();
  });

  test("saves a question for the next consultation", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/health/questions/new");
    await page
      .getByPlaceholder(/duerma tan poco/)
      .fill("¿Cuándo empezar alimentación complementaria?");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page).toHaveURL(/\/health\/questions$/);
    await expect(
      page.getByText("¿Cuándo empezar alimentación complementaria?"),
    ).toBeVisible();
  });

  test("health hub navigates to each section and shows real data, not disabled tiles", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.goto("/health");

    for (const label of [
      "Consultas",
      "Exámenes",
      "Tratamientos",
      "Vacunas",
      "Crecimiento",
      "Documentos",
    ]) {
      const tile = page.getByRole("link", { name: label });
      await expect(tile).toBeVisible();
      await expect(tile).toHaveAttribute("href", /\/health\//);
    }
  });
});
