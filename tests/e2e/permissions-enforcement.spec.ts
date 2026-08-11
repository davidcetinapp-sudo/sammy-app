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

async function inviteAndJoin(
  page: import("@playwright/test").Page,
  roleButtonLabel: string,
) {
  await page.goto("/family/invite");
  await page.getByRole("button", { name: roleButtonLabel }).click();
  await page.getByRole("button", { name: "Generar invitación" }).click();
  const link = await page.locator("p.font-mono").textContent();
  const joinPath = new URL(link!.trim()).pathname;

  await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
  await page.goto(joinPath);
  await page.getByRole("button", { name: "Unirme" }).click();
  await expect(page.getByText("¡Listo!")).toBeVisible();
}

/**
 * M8-P1-a — enforcement real de `hasPermission()` fuera de `/family`
 * (antes, un viewer/caregiver sin acceso a un área podía navegar
 * directo a un formulario y guardar igual). Mismo escenario de
 * "dispositivo compartido" que `family.spec.ts`.
 */
test.describe("M8-P1-a — Enforcement de permisos por área", () => {
  test("a viewer with no areas granted is blocked from viewing and editing", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await inviteAndJoin(page, "Solo lectura");

    // Viewer arranca sin ningún área concedida (defaultPermissionsForRole).
    await page.goto("/register/sleep");
    await expect(page.getByText("Sin acceso")).toBeVisible();

    await page.goto("/health/treatments");
    await expect(page.getByText("Sin acceso")).toBeVisible();
  });

  test("a caregiver only has routine access by default — health stays blocked", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await inviteAndJoin(page, "Cuidador");

    // Caregiver arranca con "routine" concedido — puede registrar sueño.
    await page.goto("/register/sleep");
    await expect(page.getByText("Sin acceso")).not.toBeVisible();
    await expect(page.getByRole("button", { name: /Empezó una siesta/ })).toBeVisible();

    // Pero "health"/"treatments" siguen sin conceder por default.
    await page.goto("/health/treatments");
    await expect(page.getByText("Sin acceso")).toBeVisible();
  });

  test("a caregiver granted 'health' can view but the owner-only areas stay separate", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.goto("/family/invite");
    await page.getByRole("button", { name: "Cuidador" }).click();
    await page.locator("label", { hasText: "Salud" }).getByRole("checkbox").check();
    await page.getByRole("button", { name: "Generar invitación" }).click();
    const link = await page.locator("p.font-mono").textContent();
    const joinPath = new URL(link!.trim()).pathname;

    await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
    await page.goto(joinPath);
    await page.getByRole("button", { name: "Unirme" }).click();
    await expect(page.getByText("¡Listo!")).toBeVisible();

    // "health" fue concedido explícitamente en la invitación — un
    // caregiver (no viewer) con el área concedida puede ver Y editar.
    await page.goto("/health/consultations/new");
    await expect(page.getByText("Sin acceso")).not.toBeVisible();
    await expect(page.getByPlaceholder("Pediatría")).toBeVisible();
  });
});
