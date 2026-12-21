import { expect, it } from "vitest";

// TEMPORARY: fails on purpose to prove that a red test blocks the production release. Reverted right after.
it("release gate drill (fails on purpose)", () => {
  expect("broken").toBe("working");
});
