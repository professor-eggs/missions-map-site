import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

/** Every test gets the same timeout, so no test needs a literal one. */
const TEST_TIMEOUT_MS = 10_000;

export default defineConfig({
  plugins: [solid()],
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          environment: "node",
          include: ["cli/**/*.test.ts", "src/**/*.test.ts", "tests/**/*.test.ts"],
          name: "node",
        },
      },
      {
        // Component tests need a DOM, and can assert no Solid diagnostics (proposal 0002).
        extends: true,
        test: {
          environment: "jsdom",
          include: ["src/**/*.test.tsx", "tests/**/*.test.tsx"],
          name: "dom",
          setupFiles: ["@solidjs/diagnostics/vitest"],
        },
      },
    ],
    testTimeout: TEST_TIMEOUT_MS,
  },
});
