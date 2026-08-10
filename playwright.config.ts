import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Un reintento local absorbe timing transitorio residual sin ocultar
  // fallos reales: un fallo consistente sigue rompiendo el gate.
  retries: process.env.CI ? 2 : 1,
  // Serial en local: con >1 worker, varios navegadores (sobre todo
  // webkit) compitiendo por CPU en esta máquina retrasan la
  // hidratación de React lo suficiente para que Playwright llene un
  // input antes de que React haya conectado sus listeners — el DOM
  // muestra el valor pero el estado de React se queda vacío y el
  // botón de guardar nunca se habilita. No es un bug de la app (se
  // reproduce igual de forma aislada con 1 worker); es contención de
  // recursos del runner local. CI ya corre con 1 worker por defecto.
  workers: 1,
  // El default de 5s para `expect(...).toHaveURL()`/`toBeVisible()`
  // etc. es corto para webkit en este runner (Windows) bajo carga —
  // ver nota de `workers` arriba. 10s da margen real sin volverse
  // indefinido: un fallo genuino de la app sigue fallando el test.
  expect: { timeout: 10_000 },
  reporter: [["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 10_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    command: "npm run build && npm run start -- -p 4173",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
