import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "node",
    globalSetup: ["./tests/global-setup.ts"],
    setupFiles: ["./tests/setup-env.ts"],
    exclude: ["node_modules", ...(process.env.E2E_BASE_URL ? [] : ["tests/e2e/**"])],
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 120000,
  },
});
