import { test, expect } from "@playwright/test";

/**
 * E2E de M1: onboarding completo → shell principal → bottom nav.
 * Cada test parte de un contexto de navegador limpio (IndexedDB vacía),
 * así que siempre debe empezar en /onboarding — cubre exactamente el
 * primer uso real de un usuario nuevo, offline-first desde el
 * primer segundo (sin red, sin Firebase).
 */
test("completes onboarding and lands on /today with the new profile", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding$/);

  await page.getByRole("button", { name: "Comenzar" }).click();

  await page.getByPlaceholder("Samuel").fill("Samuel");
  await page.getByLabel("Fecha de nacimiento").fill("2026-04-10");
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: "Entendido" }).click();

  await expect(page.getByText("Samuel", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Empezar a usar SAMMY" }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("heading", { name: "Samuel" })).toBeVisible();
});

test("bottom nav moves between Hoy, Historia, Salud and Perfil", async ({ page }) => {
  // Crea el perfil rápido reutilizando el flujo de arriba.
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.getByPlaceholder("Samuel").fill("Samuel");
  await page.getByLabel("Fecha de nacimiento").fill("2026-04-10");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Entendido" }).click();
  await page.getByRole("button", { name: "Empezar a usar SAMMY" }).click();
  await expect(page).toHaveURL(/\/today$/);

  const nav = page.getByRole("navigation", { name: "Navegación principal" });

  await nav.getByRole("link", { name: "Historia", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Historia" })).toBeVisible();

  await nav.getByRole("link", { name: "Salud", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Salud" })).toBeVisible();

  await nav.getByRole("link", { name: "Perfil", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Perfil" })).toBeVisible();

  await nav.getByRole("link", { name: "Registro rápido" }).click();
  await expect(page.getByText("¿Qué quieres registrar?")).toBeVisible();
});
