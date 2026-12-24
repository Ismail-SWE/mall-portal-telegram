import { readFileSync } from "node:fs";
import path from "node:path";

const FILE = path.join(process.cwd(), "public/css/main.css");

// The text of the style file, for the <style> element of every page: a phone then needs no second trip to the server
// before it can draw anything. Null if the file cannot be read: the layout links to it instead, so the page never loses its look.
function readStyles(): string | null {
  try {
    // The comments are for us, not for the visitor's phone.
    return readFileSync(FILE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  } catch {
    console.error("The style file cannot be read, pages link to it");
    return null;
  }
}

const atStart = readStyles();

// Live, the file cannot change while the server runs. Locally it is read each time, so an edit is seen at once.
export const styles = () => (process.env.VERCEL ? atStart : readStyles());
