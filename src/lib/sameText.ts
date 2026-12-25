import { createHash, timingSafeEqual } from "node:crypto";

// Compares hashes, so the time taken says nothing about the secret.
export function sameText(a: string, b: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}
