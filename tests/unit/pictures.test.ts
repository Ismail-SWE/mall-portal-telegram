import { existsSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { PICTURES } from "../../src/lib/pictures.js";

it("every picture offered to the admin exists, and no store picture is missing", () => {
  expect(PICTURES.filter((picture) => !existsSync(`public${picture}`))).toEqual([]);
  expect(PICTURES.filter((picture) => picture.startsWith("/img/stores/"))).toHaveLength(readdirSync("public/img/stores").length);
});
