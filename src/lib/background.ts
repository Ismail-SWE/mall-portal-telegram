import { waitUntil } from "@vercel/functions";

// Work that nobody waits for. Vercel may stop the server right after the answer; waitUntil asks it to stay until this is done.
// Outside Vercel waitUntil does nothing, and the work simply goes on. A failure is only noted: the visitor has the answer already.
export function inBackground(name: string, work: Promise<unknown>): void {
  waitUntil(
    work.catch((error: unknown) => {
      // Only the type: the message can contain the address of the database.
      console.error(`${name} failed:`, error instanceof Error ? error.name : "unknown error");
    }),
  );
}
