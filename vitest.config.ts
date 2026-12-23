import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Tests of browser scripts are plain JavaScript, like the scripts: server code must not see browser types.
    include: ["tests/**/*.test.{ts,js}"],
    // The first run downloads the temporary MongoDB program, which takes a while.
    hookTimeout: 300_000,
    testTimeout: 30_000,
  },
});
