import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pwTestPath = (() => {
  try {
    return require.resolve("@playwright/test");
  } catch {
    return "/home/zoro/Roger/Projects/All-Stack/Environment/airsense/frontend/node_modules/@playwright/test";
  }
})();
const { defineConfig } = require(pwTestPath);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "../test-results/pw-artifacts",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://localhost:3104",
    headless: true,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    },
    acceptDownloads: true,
  },
});
