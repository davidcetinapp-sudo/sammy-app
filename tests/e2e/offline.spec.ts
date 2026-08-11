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
 * Visita, en línea, las rutas que el flujo offline necesitará después
 * — Next.js App Router solo puede navegar sin red del lado del
 * cliente hacia una ruta cuyo payload ya está en el router cache; una
 * ruta nunca visitada sí requiere un fetch, offline o no. Un usuario
 * real de la PWA ya tendría estas rutas "tibias" de usar la app antes
 * de perder señal — esto simula exactamente eso, no un atajo del test.
 */
async function warmUpRoutes(page: import("@playwright/test").Page) {
  await page.getByRole("link", { name: "Registro rápido" }).click();
  await page.getByRole("link", { name: "Pañal" }).first().click();
  await page.getByRole("link", { name: "Historia" }).click();
  await page.getByRole("link", { name: "Hoy" }).click();
  await expect(page).toHaveURL(/\/today$/);
}

// M11 — Offline real: SAMMY es offline-first (IndexedDB, sección 42
// del master doc) — estos tests cortan la red de verdad con
// `context.setOffline`, registran datos reales mientras la app está
// offline, y confirman que sobreviven a la reconexión. No hay backend
// configurado, así que no se puede probar "syncStatus pasa a synced"
// (bloqueo externo, ver docs/PROGRESS.md).
test.describe("M11 — Offline real", () => {
  test("shows the offline banner when the network drops, and hides it on reconnect", async ({
    page,
    context,
  }) => {
    await completeOnboarding(page);
    const banner = page.getByRole("status").filter({ hasText: "Sin conexión" });
    await expect(banner).not.toBeVisible();

    await context.setOffline(true);
    await expect(banner).toBeVisible();

    await context.setOffline(false);
    await expect(banner).not.toBeVisible();
  });

  test("registers a diaper change while offline via in-app navigation, and it shows up in Historia", async ({
    page,
    context,
  }) => {
    await completeOnboarding(page);
    await warmUpRoutes(page);

    await context.setOffline(true);

    await page.getByRole("link", { name: "Registro rápido" }).click();
    // "Pañal" puede aparecer dos veces (Frecuentes + cuadrícula
    // completa) si `warmUpRoutes` ya lo visitó antes — ver M3-P1-b.
    await page.getByRole("link", { name: "Pañal" }).first().click();
    await page.getByRole("button", { name: "Mojado" }).click();
    await expect(page.getByText("Pañal registrado")).toBeVisible();

    await page.getByRole("link", { name: "Historia" }).click();
    await expect(page.getByText("Pañal", { exact: true })).toBeVisible();
  });

  test("data written while offline survives reconnecting and a full reload", async ({
    page,
    context,
  }) => {
    await completeOnboarding(page);
    await warmUpRoutes(page);

    await context.setOffline(true);
    await page.getByRole("link", { name: "Registro rápido" }).click();
    // "Pañal" puede aparecer dos veces (Frecuentes + cuadrícula
    // completa) si `warmUpRoutes` ya lo visitó antes — ver M3-P1-b.
    await page.getByRole("link", { name: "Pañal" }).first().click();
    await page.getByRole("button", { name: "Deposición" }).click();
    await expect(page.getByText("Pañal registrado")).toBeVisible();

    await context.setOffline(false);
    await page.getByRole("link", { name: "Historia" }).click();
    await page.reload();

    const entries = page.getByText("Pañal", { exact: true });
    await expect(entries.first()).toBeVisible();
    await expect(entries).toHaveCount(1);
  });
});
