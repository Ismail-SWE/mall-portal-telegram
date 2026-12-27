import { createHmac } from "node:crypto";

export const BOT_TOKEN = `1:${"a".repeat(35)}`;

// What Telegram gives to a Mini App, signed as Telegram does it.
export function initData(telegramId: number, changes: Record<string, string> = {}, token = BOT_TOKEN): string {
  const fields = { user: JSON.stringify({ id: telegramId, first_name: "Ism" }), auth_date: String(Math.floor(Date.now() / 1000)), ...changes };
  const text = Object.entries(fields).map(([name, value]) => `${name}=${value}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  return String(new URLSearchParams({ ...fields, hash: createHmac("sha256", secret).update(text).digest("hex") }));
}
