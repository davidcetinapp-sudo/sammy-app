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

test("backfills a sleep session start time instead of using 'now' (M3-P1-a)", async ({
  page,
}) => {
  await completeOnboarding(page);

  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60_000);
  const local = new Date(twoHoursAgo.getTime() - twoHoursAgo.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
  const expectedLabel = twoHoursAgo.toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });

  await page.goto("/register/sleep");
  await page.getByRole("button", { name: /Hora de inicio/ }).click();
  await page.locator('input[type="datetime-local"]').fill(local);
  await page.getByRole("button", { name: /Empezó una siesta/ }).click();
  await expect(page.getByText("Sueño registrado")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();

  await page.goto("/today");
  await expect(page.getByText(`Desde las ${expectedLabel}`)).toBeVisible();
});

test("shows recently used categories as shortcuts on the register hub (M3-P1-b)", async ({
  page,
}) => {
  await completeOnboarding(page);

  await page.goto("/register");
  await expect(page.getByText("Frecuentes")).not.toBeVisible();

  // Entrar a "Pañal" un par de veces cuenta como uso. Desde la segunda
  // vuelta, "Pañal" ya aparece dos veces (Frecuentes + cuadrícula
  // completa) — `.first()` evita el strict-mode violation.
  await page.getByRole("link", { name: "Pañal" }).click();
  await expect(page).toHaveURL(/\/register\/diaper$/);
  await page.goto("/register");
  await page.getByRole("link", { name: "Pañal" }).first().click();
  await expect(page).toHaveURL(/\/register\/diaper$/);

  await page.goto("/register");
  await expect(page.getByText("Frecuentes")).toBeVisible();
  await expect(page.getByText("Todas")).toBeVisible();
  // "Pañal" ahora aparece dos veces: en Frecuentes y en la cuadrícula completa.
  await expect(page.getByRole("link", { name: "Pañal" })).toHaveCount(2);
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
