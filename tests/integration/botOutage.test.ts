import type { Bot } from "grammy";
import { expect, it } from "vitest";
import { createBot } from "../../src/bot/bot.js";

// In a file of its own: no connection was ever opened here, like on a server that starts while the database is down.
it("says that the service is down when the database is, in the language of the visitor's Telegram", async () => {
  delete process.env.MONGODB_URI;
  const sent: any[] = [];
  const bot = createBot(`1:${"a".repeat(35)}`, "https://mall.example", { botInfo: { id: 1, is_bot: true, first_name: "T", username: "t_bot" } as Bot["botInfo"] });
  bot.api.config.use(async (_previous, _method, payload) => {
    sent.push(payload);
    return { ok: true, result: true } as any;
  });
  const chat = { id: 7, type: "private", first_name: "A" };
  // No error comes out, so the webhook answers 200 and Telegram does not repeat the message.
  await bot.handleUpdate({ update_id: 1, message: { message_id: 1, date: 0, chat, from: { ...chat, is_bot: false, language_code: "ru" }, text: "nike" } } as any);
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toContain("Сервис временно недоступен");
});
