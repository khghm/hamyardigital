import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
      "next/server": path.resolve(__dirname, "tests/stubs/next-server.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
    env: {
      DATABASE_URL: "file:./test.db",
      AUTH_SECRET: "test_secret_0123456789abcdef0123456789abcdef",
      STORAGE_DIR: "./storage-test",
      MAX_UPLOAD_MB: "8",
      MAX_PDF_MB: "20",
      NODE_ENV: "test",
    },
  },
});
