import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Un reintento local absorbe timing transitorio (hidratación bajo
  // carga con muchos workers en paralelo) sin ocultar fallos reales:
  // un fallo consistente sigue rompiendo el gate tras el reintento.
  retries: process.env.CI ? 2 : 1,
  // Limitar workers evita contención de recursos en máquinas de
  // desarrollo (2 navegadores × N tests en paralelo compitiendo por
  // CPU ralentiza la hidratación de React lo suficiente para causar
  // falsos negativos de timing).
  workers: process.env.CI ? 1 : 4,
  reporter: [["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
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
