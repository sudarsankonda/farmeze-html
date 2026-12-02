import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    fileParallelism: false,
    include: ["app/**/*.test.{ts,tsx}"],
    maxWorkers: 1,
    restoreMocks: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
