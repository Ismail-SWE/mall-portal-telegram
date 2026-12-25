import type { Bot } from "grammy";
import express from "express";
import request from "supertest";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createBot } from "../../src/bot/bot.js";
import { botRouter } from "../../src/routes/bot.js";

const token = `1:${"a".repeat(35)}`;
const secret = "s".repeat(40);
const botInfo = { id: 1, is_bot: true, first_name: "T", username: "t_bot" } as Bot["botInfo"];
const chat = { id: 7, type: "private", first_name: "A" };
const from = { ...chat, is_bot: false, language_code: "ru" };
let sent: any[];

beforeEach(() => {
  // No connection was ever opened in this file, like on a server that starts while the database is down.
  delete process.env.MONGODB_URI;
  Object.assign(process.env, { BOT_TOKEN: token, BOT_WEBHOOK_SECRET: secret, PUBLIC_BASE_URL: "https://mall.example" });
  sent = [];
});
afterEach(() => {
  for (const name of ["BOT_TOKEN", "BOT_WEBHOOK_SECRET", "PUBLIC_BASE_URL"]) delete process.env[name];
});

function deliver(update: object, answer: () => Promise<unknown> = async () => ({ ok: true, result: true })) {
  const bot = createBot(token, "https://mall.example", { botInfo });
  bot.api.config.use(async (_previous, _method, payload) => {
    sent.push(payload);
    return (await answer()) as any;
  });
  return request(express().use(botRouter(() => bot))).post("/bot/webhook").set("X-Telegram-Bot-Api-Secret-Token", secret).send({ update_id: 1, ...update });
}
const message = { message: { message_id: 1, date: 0, chat, from, text: "nike" } };

it("says that the service is down when the database is, in the language of the visitor's Telegram", async () => {
  // 200, so Telegram does not repeat the message.
  expect((await deliver(message)).status).toBe(200);
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toContain("Сервис временно недоступен");
});

it("is told again about a visitor who blocked the bot, and does not write to them", async () => {
  const member = (status: string) => ({ status, user: botInfo });
  const update = { my_chat_member: { chat, from, date: 0, old_chat_member: member("member"), new_chat_member: member("kicked") } };
  expect((await deliver(update)).status).toBe(503);
  expect(sent).toEqual([]);
});

it("does not ask for the same message again when Telegram answers too slowly", async () => {
  const slow = () => new Promise((resolve) => setTimeout(resolve, 11_000, { ok: true, result: true }));
  expect((await deliver(message, slow)).status).toBe(200);
}, 15_000);
