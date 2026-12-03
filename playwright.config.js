// Configuration des tests de bout en bout (tests/e2e).
const { defineConfig, devices } = require("@playwright/test");

// Pour utiliser un Chromium déjà installé : CHROMIUM_PATH=/chemin/vers/chrome npm run test:e2e
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

module.exports = defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    launchOptions,
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "ordinateur", use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "telephone", use: { ...devices["Pixel 7"], launchOptions } }
  ],
  webServer: {
    command: "node tests/e2e/serveur.js",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI
  }
});
