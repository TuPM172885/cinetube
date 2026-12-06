import { defineConfig } from "@playwright/test";

/**
 * Mobile checks (screenshots + load metrics) against the production build: `npm run build` first,
 * then `npm run e2e`. Uses its own port so it never collides with a running `next dev`. These are
 * not part of `npm test` (Vitest only picks up tests/**\/*.test.ts).
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const NODE = process.execPath;

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e-results/artifacts",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    locale: "vi-VN",
    // The service worker would answer navigations itself and blur the network numbers.
    serviceWorkers: "block",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `"${NODE}" node_modules/next/dist/bin/next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
