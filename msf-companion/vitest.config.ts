import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    exclude: ["e2e/**", "node_modules/**", ".next/**", "functions/node_modules/**", "tests/executive/**"],
    pool: "forks",
    maxWorkers: 4,
  },
});
