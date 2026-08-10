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

// M8 — Familia. Sin backend multi-dispositivo (bloqueo externo, ver
// docs/PROGRESS.md), el escenario real soportado es "varios cuidadores
// comparten el mismo dispositivo": cada uno con su propia sesión local
// (`sammy_local_user_id`), la misma base Dexie — exactamente lo que
// simulamos aquí limpiando solo esa clave de localStorage entre pasos.
test.describe("M8 — Familia", () => {
  test("the onboarding creator is the family's Owner", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/family");
    await expect(page.getByText("Tú")).toBeVisible();
    await expect(page.getByText("Owner / Tutor")).toBeVisible();
  });

  test("inviting a caregiver generates a one-time link that grants access on redemption", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.goto("/family/invite");
    await page.getByRole("button", { name: "Cuidador" }).click();
    // Concede acceso a Salud además del default (rutina).
    await page.locator("label", { hasText: "Salud" }).getByRole("checkbox").check();
    await page.getByRole("button", { name: "Generar invitación" }).click();

    await expect(page.getByText(/^http/)).toBeVisible();
    const link = await page.locator("p.font-mono").textContent();
    expect(link).toContain("/join/");
    const joinPath = new URL(link!.trim()).pathname;

    // Simula un segundo cuidador en el mismo dispositivo: nueva sesión
    // local, misma base Dexie (ver nota del describe).
    await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
    await page.goto(joinPath);

    await expect(page.getByText(/Únete a/)).toBeVisible();
    await expect(page.getByText("Cuidador")).toBeVisible();
    await page.getByRole("button", { name: "Unirme" }).click();

    await expect(page.getByText("¡Listo!")).toBeVisible();

    await page.goto("/family");
    // Sin displayName guardado, el nombre de cada fila cae al label del
    // rol — cada uno aparece dos veces (nombre + rol de esa fila).
    await expect(page.getByText("Owner / Tutor")).toHaveCount(2);
    await expect(page.getByText("Cuidador")).toHaveCount(2);
  });

  test("an invitation can only be redeemed once", async ({ page }) => {
    await completeOnboarding(page);

    await page.goto("/family/invite");
    await page.getByRole("button", { name: "Solo lectura" }).click();
    await page.getByRole("button", { name: "Generar invitación" }).click();
    const link = await page.locator("p.font-mono").textContent();
    const joinPath = new URL(link!.trim()).pathname;

    await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
    await page.goto(joinPath);
    await page.getByRole("button", { name: "Unirme" }).click();
    await expect(page.getByText("¡Listo!")).toBeVisible();

    // Un tercer cuidador intenta usar el mismo enlace — ya está usado.
    await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
    await page.goto(joinPath);
    await expect(page.getByText("Invitación usada")).toBeVisible();
  });

  test("the owner can revoke a caregiver's access", async ({ page }) => {
    await completeOnboarding(page);
    const ownerId = await page.evaluate(() =>
      window.localStorage.getItem("sammy_local_user_id"),
    );

    await page.goto("/family/invite");
    await page.getByRole("button", { name: "Cuidador" }).click();
    await page.getByRole("button", { name: "Generar invitación" }).click();
    const link = await page.locator("p.font-mono").textContent();
    const joinPath = new URL(link!.trim()).pathname;

    await page.evaluate(() => window.localStorage.removeItem("sammy_local_user_id"));
    await page.goto(joinPath);
    await page.getByRole("button", { name: "Unirme" }).click();

    // Vuelve a ser el Owner original (misma sesión local de antes) para poder revocar.
    await page.evaluate(
      (id) => window.localStorage.setItem("sammy_local_user_id", id!),
      ownerId,
    );
    await page.goto("/family");

    const revokeButton = page.getByRole("button", { name: /Revocar acceso de/ });
    await expect(revokeButton).toBeVisible();
    await revokeButton.click();
    await expect(revokeButton).not.toBeVisible();
  });
});
