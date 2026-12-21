import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);

// With TypeScript 7, Vercel writes its own tsconfig.json into a temporary folder that "extends" ours
// and compiles from there. A plain "npm run typecheck" does not catch problems that appear only then.
describe("Vercel build", () => {
  it("type-checks and compiles the app from a temporary config folder", () => {
    const temp = mkdtempSync(path.join(tmpdir(), "vercel-typescript-"));
    try {
      const config = {
        extends: path.resolve("tsconfig.json"),
        compilerOptions: { noEmit: false, outDir: path.join(temp, "output"), rootDir: process.cwd() },
        files: [path.resolve("src/app.ts")],
        include: [],
        exclude: [],
      };
      const configFile = path.join(temp, "tsconfig.json");
      writeFileSync(configFile, JSON.stringify(config));

      const tsc = path.join(path.dirname(require.resolve("typescript/package.json")), "bin", "tsc");
      let errors = "";
      try {
        execFileSync(process.execPath, [tsc, "--project", configFile], { encoding: "utf8" });
      } catch (error) {
        errors = String((error as { stdout?: string }).stdout ?? error);
      }
      expect(errors).toBe("");
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
