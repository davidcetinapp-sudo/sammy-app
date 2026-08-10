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

async function hasWebAudio(page: import("@playwright/test").Page): Promise<boolean> {
  return page.evaluate(
    () =>
      typeof window.AudioContext !== "undefined" ||
      typeof (window as unknown as { webkitAudioContext?: unknown })
        .webkitAudioContext !== "undefined",
  );
}

// M9 — Calma. Los sonidos se sintetizan en vivo con Web Audio API
// (sin archivos de terceros); el clic del usuario en el botón del
// sonido es el "gesto" que las políticas de autoplay del navegador
// exigen para permitir audio.
//
// Playwright's bundled WebKit (proyecto mobile-safari) no incluye Web
// Audio API en absoluto — ni `AudioContext` ni `webkitAudioContext`,
// confirmado directamente vía `page.evaluate` (no es un bug de SAMMY:
// Safari real sí soporta Web Audio sin prefijo desde 14.1). Los tests
// que dependen de reproducción real se saltan ahí (`test.skip`) en vez
// de fallar por una limitación del entorno de pruebas — ver
// docs/RISKS.md. El camino de error real (navegador sin Web Audio) sí
// se prueba de forma determinística, en cualquier navegador, más abajo.
test.describe("M9 — Calma", () => {
  test("Today links to Calm, and playing a sound shows a live timer that can be stopped", async ({
    page,
  }) => {
    await completeOnboarding(page);

    await page.getByRole("link", { name: "Calma" }).click();
    await expect(page).toHaveURL(/\/calm$/);

    test.skip(
      !(await hasWebAudio(page)),
      "Este navegador de prueba no soporta Web Audio API",
    );

    await page.getByRole("button", { name: /Lluvia/ }).click();
    await expect(page.getByText("00:0", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "Detener" }).click();
    await expect(page.getByText("¿Este sonido ayudó")).toBeVisible();
  });

  test("giving positive feedback twice for the same sound marks it as Favorito", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.goto("/calm");
    test.skip(
      !(await hasWebAudio(page)),
      "Este navegador de prueba no soporta Web Audio API",
    );

    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: /Océano/ }).click();
      await page.getByRole("button", { name: "Detener" }).click();
      await page.getByRole("button", { name: "Sí" }).click();
      await expect(page.getByText("¿Este sonido ayudó")).not.toBeVisible();
    }

    await expect(page.getByText("Favorito")).toBeVisible();
  });

  test("gracefully shows an error (never a silent hang) when Web Audio API is unavailable", async ({
    page,
  }) => {
    await completeOnboarding(page);
    // Fuerza el mismo estado que Playwright's WebKit tiene de forma
    // nativa — determinístico en cualquier navegador, no depende de
    // que el runner de turno carezca de audio por casualidad.
    await page.addInitScript(() => {
      // @ts-expect-error - se elimina intencionalmente para la prueba
      delete window.AudioContext;
      // @ts-expect-error - se elimina intencionalmente para la prueba
      delete window.webkitAudioContext;
    });
    await page.goto("/calm");

    await page.getByRole("button", { name: /Ambiente/ }).click();
    await expect(page.getByTestId("calm-playback-error")).toBeVisible();
    // Nunca queda "reproduciendo" a medias ni crea una sesión fantasma.
    await expect(page.getByRole("button", { name: "Detener" })).not.toBeVisible();
  });

  test("cry detection is honestly disabled without the feature flag", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.goto("/calm");

    await page.getByRole("link", { name: "Detector de llanto" }).click();
    await expect(page).toHaveURL(/\/calm\/cry-detection$/);
    await expect(page.getByText(/deshabilitada en este build/)).toBeVisible();
  });
});
