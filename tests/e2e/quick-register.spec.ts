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
 * E2E de M3: registro rápido real (no solo el placeholder de M1) y su
 * reflejo en Historia. Cubre sección 11 y 33 del master doc.
 */
test("logs a diaper change and sees it in Historia", async ({ page }) => {
  await completeOnboarding(page);

  await page.goto("/register/diaper");
  await page.getByRole("button", { name: "Mojado" }).click();
  await expect(page.getByText("Pañal registrado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  await page.goto("/history");
  // "Mojado" es el texto único del evento; "Pañal" también matchea el
  // chip de filtro y el empty-state genérico, así que no sirve solo.
  await expect(page.getByText("Mojado")).toBeVisible();
});

test("starts and ends a sleep session, reflected on Today and Historia", async ({
  page,
}) => {
  await completeOnboarding(page);

  await page.goto("/register/sleep");
  await page.getByRole("button", { name: /Empezó una siesta/ }).click();
  await expect(page.getByText("Sueño registrado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  // La sesión activa debe verse en /today.
  await page.goto("/today");
  await expect(page.getByText("Durmiendo (siesta)")).toBeVisible();

  // Finalizarla desde /register/sleep.
  await page.goto("/register/sleep");
  await page.getByRole("button", { name: "Finalizar sueño" }).click();
  await expect(page.getByText("Sueño finalizado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  await page.goto("/history");
  await expect(page.getByText("Sueño").first()).toBeVisible();
});

test("undo removes the just-created record", async ({ page }) => {
  await completeOnboarding(page);

  await page.goto("/register/note");
  await page.getByPlaceholder(/cosquillas/).fill("Nota de prueba E2E");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Nota guardada")).toBeVisible();

  await page.getByRole("button", { name: "Deshacer" }).click();

  await page.goto("/history");
  await expect(page.getByText("Nota de prueba E2E")).toHaveCount(0);
});
