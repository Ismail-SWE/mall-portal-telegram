import { afterEach, expect, it, vi } from "vitest";
import { forgetPages } from "../../src/services/pageCache.js";

// Vercel gives its functions this object; @vercel/functions reads it.
const context = Symbol.for("@vercel/request-context");
const withPurge = (dangerouslyDeleteByTag: (tag: string) => Promise<void>) =>
  Object.assign(globalThis, { [context]: { get: () => ({ purge: { dangerouslyDeleteByTag } }) } });

afterEach(() => {
  Reflect.deleteProperty(globalThis, context);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("asks Vercel to delete the shopper pages, and once more after a failure", async () => {
  const purge = vi.fn<(tag: string) => Promise<void>>().mockRejectedValueOnce(new Error("429")).mockResolvedValue();
  withPurge(purge);
  await forgetPages();
  expect(purge.mock.calls.map(([tag]) => tag)).toEqual(["pages", "pages"]);
});

it("does not wait without end when Vercel does not answer", async () => {
  vi.useFakeTimers();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  withPurge(() => new Promise(() => {}));
  const done = forgetPages();
  await vi.advanceTimersByTimeAsync(7000);
  await done;
  expect(log).toHaveBeenCalledOnce();
});
