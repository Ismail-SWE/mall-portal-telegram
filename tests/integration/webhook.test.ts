import { Bot } from "grammy";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBot } from "../../src/bot/bot.js";
import { createApp } from "../../src/app.js";

const token = `123456:${"a".repeat(35)}`;
const secret = "s".repeat(40);
const botInfo = { id: 123456, is_bot: true, first_name: "Test", username: "test_bot" } as Bot["botInfo"];

// A bot that records what it would send instead of calling Telegram.
function fakeBot(sent: { method: string; payload: any }[], fail = false) {
  const bot = createBot(token, "https://mall.example", { botInfo });
  bot.api.config.use(async (_previous, method, payload) => {
    sent.push({ method, payload });
    if (fail) throw new Error("blocked");
    return { ok: true, result: true } as any;
  });
  return bot;
}

function startUpdate(language: string, chatType = "private") {
  return {
    update_id: 1,
    message: {
      message_id: 1,
      date: 0,
      chat: { id: 7, type: chatType, first_name: "A" },
      from: { id: 7, is_bot: false, first_name: "A", language_code: language },
      text: "/start",
      entities: [{ type: "bot_command", offset: 0, length: 6 }],
    },
  };
}

async function send(update: object, header: string | null = secret, fail = false) {
  const sent: { method: string; payload: any }[] = [];
  const { botRouter } = await import("../../src/routes/bot.js");
  const express = (await import("express")).default;
  const app = express().use(botRouter(() => fakeBot(sent, fail)));
  const post = request(app).post("/bot/webhook");
  if (header !== null) post.set("X-Telegram-Bot-Api-Secret-Token", header);
  const response = await post.send(update);
  return { status: response.status, sent };
}

describe("/bot/webhook", () => {
  beforeEach(() => {
    process.env.BOT_TOKEN = token;
    process.env.BOT_WEBHOOK_SECRET = secret;
    process.env.PUBLIC_BASE_URL = "https://mall.example/";
  });
  afterEach(() => {
    delete process.env.BOT_TOKEN;
    delete process.env.BOT_WEBHOOK_SECRET;
    delete process.env.PUBLIC_BASE_URL;
  });

  it("rejects a request without the secret or with a wrong one", async () => {
    for (const header of [null, "wrong"]) {
      const result = await send(startUpdate("uz"), header);
      expect(result.status).toBe(401);
      expect(result.sent).toEqual([]);
    }
  });

  it("is closed (503) while the bot is not configured", async () => {
    delete process.env.BOT_WEBHOOK_SECRET;
    expect((await request(createApp()).post("/bot/webhook").send({})).status).toBe(503);
  });

  it("answers /start with a button that opens the store page in the user's language", async () => {
    const { status, sent } = await send(startUpdate("ru"));
    expect(status).toBe(200);
    expect(sent[0]?.method).toBe("sendMessage");
    expect(sent[0]?.payload.reply_markup.inline_keyboard[0][0].web_app.url).toBe(
      "https://mall.example/ru/stores/sarbon",
    );
  });

  it("stays silent in a group", async () => {
    expect((await send(startUpdate("uz", "group"))).sent).toEqual([]);
  });

  it("still answers 200 when the reply fails, and refuses a body that is not an update", async () => {
    expect((await send(startUpdate("uz"), secret, true)).status).toBe(200);
    expect((await send({ hello: 1 })).status).toBe(400);
  });
});
