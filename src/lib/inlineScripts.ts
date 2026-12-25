import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

// The two short scripts written inside every shopper page. The browser runs only these two: it compares their text with
// the hashes in the Content-Security-Policy header, so a script that somebody manages to put into a page does not run.
const read = (name: string) => {
  const text = readFileSync(path.join(process.cwd(), "views/inline", name), "utf8")
    // The comments are for us, not for the visitor's phone. In these files a comment always has its own line.
    .replace(/^\s*\/\/.*\n/gm, "")
    .trim();
  return { text, hash: `'sha256-${createHash("sha256").update(text).digest("base64")}'` };
};

const theme = read("telegram-theme.js");
const ready = read("telegram-ready.js");

export const inlineScripts = { theme: theme.text, ready: ready.text };
export const inlineHashes = [theme.hash, ready.hash];
