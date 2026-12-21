import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The first run downloads the temporary MongoDB program, which takes a while.
    hookTimeout: 300_000,
    testTimeout: 30_000,
  },
});
