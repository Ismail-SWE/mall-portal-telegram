import { expect, it } from "vitest";
import { readInitData } from "../../src/lib/telegramAuth.js";
import { BOT_TOKEN, initData } from "../helpers/initData.js";

const NOW = 1_800_000_000_000;
const read = (text: string, now = NOW) => readInitData(text, BOT_TOKEN, now);
const at = (ago: number) => ({ auth_date: String((NOW - ago) / 1000) });
const HOUR = 3_600_000;

it("knows the person from Telegram's signed text", () => {
  expect(read(initData(42, at(0)))).toEqual({ ok: true, telegramId: 42 });
  // Fields that Telegram adds later are signed too.
  expect(read(initData(42, { ...at(0), signature: "abc", query_id: "1", new_field: "=&?" }))).toEqual({ ok: true, telegramId: 42 });
  expect(read(initData(42, at(3 * HOUR - 1000)))).toEqual({ ok: true, telegramId: 42 });
});

it("says when it is too old", () => {
  expect(read(initData(42, at(3 * HOUR + 1000)))).toEqual({ ok: false, why: "old" });
});

const good = initData(42, at(0));
it.each([
  ["nothing", ""],
  ["another person's number put in", good.replace("42", "43")],
  ["no signature", good.replace(/&?hash=\w+/, "")],
  ["a field added", `${good}&start_param=x`],
  ["the person twice", `${good}&user=${encodeURIComponent('{"id":43}')}`],
  ["the signature of another bot", initData(42, at(0), "2:other")],
  ["a time in the future", initData(42, at(-120_000))],
  ["no time", initData(42, { auth_date: "" })],
  ["a bot", initData(42, { ...at(0), user: '{"id":42,"is_bot":true}' })],
  ["a number that is a text", initData(42, { ...at(0), user: '{"id":"42"}' })],
  ["no person", initData(42, { ...at(0), user: "" })],
  ["null", initData(42, { ...at(0), user: "null" })],
  ["too long", initData(42, { ...at(0), x: "x".repeat(5000) })],
])("refuses %s", (_name, text) => {
  expect(read(text)).toEqual({ ok: false, why: "wrong" });
});
