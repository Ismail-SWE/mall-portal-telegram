import { createHmac } from "node:crypto";
import { sameText } from "./sameText.js";

// Telegram's word about who has opened the Mini App. Everything the page itself says about the visitor can be made up; this text cannot:
// Telegram signs it with the token of the bot (core.telegram.org/bots/webapps, "Validating data received via the Mini App").

// The signature stays right for ever, so an old text that got into wrong hands must stop working by its age.
const MAX_AGE_MS = 3 * 60 * 60 * 1000;
// The clocks of Telegram and of our server differ a little.
const AHEAD_MS = 60 * 1000;
const MAX_LENGTH = 4096;

export type Identity = { ok: true; telegramId: number } | { ok: false; why: "wrong" | "old" };

export function readInitData(initData: string, botToken: string, now = Date.now()): Identity {
  const wrong = { ok: false, why: "wrong" } as const;
  if (!initData || initData.length > MAX_LENGTH) return wrong;
  const fields = [...new URLSearchParams(initData)];
  // Two fields with one name: we could check one and read the other.
  if (new Set(fields.map(([name]) => name)).size !== fields.length) return wrong;
  const { hash = "", auth_date = "", user = "" } = Object.fromEntries(fields);

  const signed = fields
    .filter(([name]) => name !== "hash")
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  if (!sameText(createHmac("sha256", secret).update(signed).digest("hex"), hash)) return wrong;

  if (!/^\d{9,11}$/.test(auth_date)) return wrong;
  const age = now - Number(auth_date) * 1000;
  if (age < -AHEAD_MS) return wrong;
  if (age > MAX_AGE_MS) return { ok: false, why: "old" };
  try {
    const { id, is_bot } = JSON.parse(user) as { id?: unknown; is_bot?: unknown };
    return Number.isSafeInteger(id) && (id as number) > 0 && !is_bot ? { ok: true, telegramId: id as number } : wrong;
  } catch {
    return wrong;
  }
}
