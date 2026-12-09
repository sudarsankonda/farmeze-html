import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5173",
    browserName: "chromium",
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      VITE_API_BASE_URL: "https://api.farmeze.test",
      VITE_FIREBASE_API_KEY: "e2e-public-api-key",
      VITE_FIREBASE_AUTH_DOMAIN: "farm-project.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "farm-project",
      VITE_FIREBASE_APP_ID: "1:123456789:web:e2e",
    },
  },
});
