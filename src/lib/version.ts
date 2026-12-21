import { readFileSync } from "node:fs";
import path from "node:path";

// The VERSION file is the only place where the version number is written.
export const version = readFileSync(path.join(process.cwd(), "VERSION"), "utf8").trim();
