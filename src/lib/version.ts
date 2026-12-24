import { readFileSync } from "node:fs";
import path from "node:path";

// The VERSION file is the only place where the version number is written.
export const version = readFileSync(path.join(process.cwd(), "VERSION"), "utf8").trim();

// Different in every release. It is added to the addresses of files that browsers keep (vercel.json).
export const assets = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ?? "dev";

// A new release may put another picture under the same name; with a new address nobody sees the old one.
// Pictures from other sites are left alone.
export const fresh = (url: string) => (/^\/(img|video)\//.test(url) ? `${url}?v=${assets}` : url);

