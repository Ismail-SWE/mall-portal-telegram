import { dangerouslyDeleteByTag } from "@vercel/functions";

// The mark on every shopper page that Vercel keeps (src/middleware/pageCache.ts).
export const PAGES_TAG = "pages";

// The change is saved already; the admin must not wait for Vercel without end.
const tooLate = () => new Promise<never>((_resolve, reject) => setTimeout(reject, 3000, new Error("No answer")).unref());

// Called after the admin saved something: Vercel deletes the kept pages and the next visitor gets a new one.
// "Delete" and not "invalidate": after the latter one visitor per page would still see the old text.
// Outside Vercel nothing is kept, and the function does nothing.
export async function forgetPages(): Promise<void> {
  for (const lastTry of [false, true]) {
    try {
      return await Promise.race([dangerouslyDeleteByTag(PAGES_TAG), tooLate()]);
    } catch (error) {
      // The change itself is saved already, so this must not look like a failed save.
      if (lastTry) console.error("Kept pages were not deleted:", error instanceof Error ? error.name : "unknown error");
      else await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
}
