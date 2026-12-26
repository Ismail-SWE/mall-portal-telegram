import { createHash } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

let stop: () => Promise<void>;
beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  process.env.PUBLIC_BASE_URL = "https://mall.example";
});
afterAll(async () => {
  delete process.env.PUBLIC_BASE_URL;
  await stop();
});
const get = (path: string) => request(createApp()).get(path);

describe("security headers of the shopper pages", () => {
  it("lets run exactly the scripts that stand in the page, and nothing else written inside it", async () => {
    for (const path of ["/uz", "/ru/stores", "/uz/map", "/uz/help", "/uz/yoq", "/xx"]) {
      const { text, headers } = await get(path);
      const policy = headers["content-security-policy"]!;
      const scripts = policy.split(";").find((part) => part.trim().startsWith("script-src"))!;
      const inline = [...text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash("sha256").update(code!).digest("base64")}'`);
      expect(inline, path).toHaveLength(2);
      expect(scripts.match(/'sha256-[^']+'/g), path).toEqual(inline);
      expect(scripts).not.toContain("unsafe");
      // No code in attributes: the policy would block it without a word.
      expect(text).not.toMatch(/\son\w+="/);
    }
  });

  it("allows a frame only to Telegram", async () => {
    const { headers } = await get("/uz");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'self' https://web.telegram.org");
    expect(headers["x-frame-options"]).toBeUndefined();
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });

  it("leaves the stricter policy of the admin panel as it is", async () => {
    process.env.JWT_SECRET = "j".repeat(40);
    process.env.CSRF_SECRET = "c".repeat(40);
    const { headers } = await get("/admin/login");
    delete process.env.JWT_SECRET;
    delete process.env.CSRF_SECRET;
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).not.toContain("telegram");
  });
});

describe("search engines", () => {
  it("the sitemap names each page and each open store in both languages, and every address opens", async () => {
    await Store.updateOne({ slug: "chanel" }, { isActive: false });
    const { status, type, text } = await get("/sitemap.xml");
    expect(status).toBe(200);
    expect(type).toBe("application/xml");
    const urls = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!);
    expect(urls).toHaveLength(2 * (6 + (await Store.countDocuments({ isActive: true }))));
    expect(text).not.toContain("chanel");
    expect(text).not.toContain("admin");
    for (const url of urls) expect((await get(url.replace("https://mall.example", ""))).status, url).toBe(200);
    await Store.updateOne({ slug: "chanel" }, { isActive: true });
  });

  it("robots.txt leads to the sitemap and does not name the admin panel", async () => {
    const { text, type } = await get("/robots.txt");
    expect(type).toBe("text/plain");
    expect(text).toContain("Sitemap: https://mall.example/sitemap.xml");
    expect(text).not.toContain("admin");
  });

  it("without the public address there is no sitemap, whatever the visitor calls the server", async () => {
    delete process.env.PUBLIC_BASE_URL;
    expect((await get("/sitemap.xml").set("Host", "evil.example")).status).toBe(404);
    expect((await get("/robots.txt")).text).not.toContain("Sitemap");
    process.env.PUBLIC_BASE_URL = "https://mall.example";
  });
});

describe("help page", () => {
  it("explains the same things in both languages, and each page leads to it", async () => {
    const uz = (await get("/uz/help")).text;
    const ru = (await get("/ru/help")).text;
    expect(uz).toContain("/delete");
    expect(ru).toContain("Найти дорогу на карте");
    expect(uz.match(/<li>/g)!.length).toBe(ru.match(/<li>/g)!.length);
    expect((await get("/uz")).text).toContain('href="/uz/help"');
  });
});
