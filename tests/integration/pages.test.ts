import { existsSync } from "node:fs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { promotionDates, timeLeft } from "../../src/controllers/present.js";
import { connectDb } from "../../src/db.js";
import { MallSettings, Promotion, Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
let stop: () => Promise<void>;

beforeAll(async () => {
  process.env.PUBLIC_BASE_URL = "https://mall.example";
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  await Store.updateOne({ slug: "nike" }, { isActive: false });
  await Store.updateOne(
    { slug: "tom-ford" },
    { telegramUrl: "https://t.me/example", workingHours: { uz: "09:00–18:00", ru: "09:00–18:00" } },
  );
});
afterAll(async () => {
  delete process.env.PUBLIC_BASE_URL;
  await stop();
});

async function page(path: string, status = 200) {
  const response = await request(app).get(path);
  expect(response.status).toBe(status);
  return response.text;
}

// The stores on the page, in order.
const cards = (html: string) => [...html.matchAll(/class="card-link" href="\/\w\w\/stores\/([^"]+)"/g)].map((match) => match[1]);

describe("catalogue", () => {
  it("lists active stores only", async () => {
    const found = cards(await page("/uz/stores"));
    expect(found).toHaveLength(23);
    expect(found).not.toContain("nike");
  });

  it("combines text, category and floor, and keeps them in the form", async () => {
    const html = await page("/uz/stores?q=krossovka&category=shoes&floor=1");
    expect(cards(html)).toEqual(["adidas"]);
    expect(html).toContain('name="q" value="krossovka"');
    expect(html).toContain('name="category" value="shoes" checked>');
    expect(html).toContain('name="floor" value="1" checked>');
    expect(cards(await page("/ru/stores?q=krossovka&category=&floor="))).toEqual(["adidas"]);
  });

  it("shows the store's current promotion on its card, and nothing on the others", async () => {
    const html = await page("/uz/stores?q=sharf");
    expect(cards(html)).toEqual(["gucci"]);
    expect(html).toContain('<p class="badge" data-optional="discount"><span data-field="discount">−20%</span></p>');
    expect(html).toContain('data-field="promotion">Sharflarga 20% chegirma</span>');
    // Chanel's promotion has not started yet.
    expect(await page("/uz/stores?q=chanel&floor=1")).toContain('data-optional="discount" hidden>');
    expect(await page("/uz/stores?q=chanel&floor=1")).not.toContain("Kosmetikaga");
  });

  it("shows an empty state with a link that clears the filters", async () => {
    const html = await page("/uz/stores?q=yoqdokon");
    expect(cards(html)).toEqual([]);
    expect(html).toContain('data-empty>');
    expect(html).toContain('href="/uz/stores" data-clear>Filtrni tozalash');
    const all = await page("/uz/stores");
    expect(all).toContain("data-empty hidden>");
    expect(all).toContain("data-clear hidden>");
  });

  it("shows the visitor's text as text, never as HTML", async () => {
    const html = await page(`/uz/stores?q=${encodeURIComponent('"><script>alert(1)</script>')}`);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });

  it.each([
    "q=chanel&q=sharf",
    "category=men&category=women",
    "floor=1&floor=2",
    "floor=abc",
    "floor=-1",
    "category[$ne]=men",
    "category=$ne",
    "%",
  ])("ignores the invalid parameter in ?%s", async (query) => {
    expect(cards(await page(`/uz/stores?${query}`))).toHaveLength(23);
  });

  it("finds nothing for an unknown category or floor, and cuts a very long text", async () => {
    expect(cards(await page("/uz/stores?category=unknown"))).toEqual([]);
    expect(cards(await page("/uz/stores?floor=9"))).toEqual([]);
    expect(await page(`/uz/stores?q=${"a".repeat(5000)}`)).toContain(`value="${"a".repeat(100)}"`);
  });
});

describe("brand search", () => {
  // Shoppers write a brand in Cyrillic or without a space.
  it.each([
    ["гуччи", "gucci"],
    ["Том Форд", "tom-ford"],
    ["tomford", "tom-ford"],
    ["адидас", "adidas"],
    ["шанель", "chanel"],
    ["диор", "dior"],
    ["макс мара", "max-mara"],
    ["старбакс", "starbucks"],
    ["Safiya", "safia"],
    ["Сафия", "safia"],
    ["сабер", "saber"],
    ["блэкберри", "blackberry"],
  ])("%s finds %s only", async (q, slug) => {
    expect(cards(await page(`/ru/stores?q=${encodeURIComponent(q)}`))).toEqual([slug]);
  });

  it("the sweets category has its four stores and its own icon", async () => {
    const html = await page("/uz/stores?category=sweets");
    expect(cards(html)).toEqual(["blackberry", "godiva", "safia", "starbucks"]);
    expect(html).toMatch(/icons\.svg\?v(=|&#x3D;)dev#sweets/);
    // Browsers keep pictures for days: without the version a new release would show old icons, or none.
    for (const path of ["/uz", "/uz/map", "/uz/stores/gucci"]) expect(await page(path), path).not.toContain("icons.svg#");
    expect((await request(app).get("/img/icons.svg")).body.toString()).toContain('id="sweets"');
  });
});

describe("store page", () => {
  it("shows its own hours, contacts and promotions", async () => {
    const html = await page("/uz/stores/tom-ford");
    expect(html).toContain("09:00–18:00");
    expect(html).toContain('href="tel:+998555000507"');
    expect(html).toContain('href="https://t.me/example"');
    expect(html).toContain("Qo&#x27;ng&#x27;iroq qilish");
    expect(await page("/uz/stores/gucci")).toContain("Sharflarga 20% chegirma");
  });

  it("shows no Telegram button for a store without a link, and the discount on the picture", async () => {
    const html = await page("/ru/stores/gucci");
    expect(html).toContain("Позвонить");
    // The robot of the page has the link of the mall; the store itself has none.
    expect(html.slice(0, html.indexOf("<details"))).not.toContain("https://t.me/");
    expect(html).toContain('<p class="badge badge-large">−20%</p>');
    expect(html).toContain("+998\u00A055\u00A0500\u00A005\u00A007");
  });

  it("falls back to the hours of the mall and hides a promotion that has not started", async () => {
    const html = await page("/ru/stores/chanel");
    expect(html).toContain("Ежедневно 10:00–22:00");
    expect(html).not.toContain("Скидка 15% на косметику");
  });
});

describe("promotions page", () => {
  it("shows active promotions of both types with the store name", async () => {
    const html = await page("/ru/promotions");
    for (const text of ["Новогодний праздник", "Скидка 20% на шарфы", "Gucci", "−20%", "Осталось"]) expect(html).toContain(text);
    for (const text of ["Осенние скидки", "Скидка 15% на косметику"]) expect(html).not.toContain(text);
    // A phone downloads the small photo, a large screen the big one.
    expect(html).toContain('<source media="(min-width: 60rem)" srcset="/img/photos/promo-gift-large.webp?v&#x3D;dev"><img src="/img/photos/promo-gift.webp?v&#x3D;dev"');
  });

  it("a promotion card leads to its store, and from the home page one of the whole mall leads to all promotions", async () => {
    const all = await page("/uz/promotions");
    expect(all).toContain('<a class="promotion-link" href="/uz/stores/gucci">Gucci</a>');
    // Here such a link would lead to the page itself.
    expect(all).not.toContain('class="promotion-link" href="/uz/promotions"');
    expect(await page("/uz")).toContain('<a class="promotion-link" href="/uz/promotions">');
  });

  it("hides the promotion of a closed store", async () => {
    await Store.updateOne({ slug: "adidas" }, { isActive: false });
    expect(await page("/uz/promotions")).not.toContain("Ikkinchi juft yarim narxda");
    await Store.updateOne({ slug: "adidas" }, { isActive: true });
  });

  it("shows the last included Tashkent day", () => {
    const dates = promotionDates(new Date("2026-12-19T19:00:00Z"), new Date("2026-12-27T19:00:00Z"), "ru");
    expect(dates).toMatch(/^20\s?–\s?27\sдекабря\s2026/);
  });
});

describe("time left", () => {
  // The last day is 27 December in Tashkent.
  const endsAt = new Date("2026-12-27T19:00:00Z");
  const left = (now: string, lang: "uz" | "ru" = "uz") => timeLeft(new Date(now), endsAt, lang);

  it("changes at Tashkent midnight, not at UTC midnight", () => {
    expect(left("2026-12-26T18:59:59.999Z")).toBe("1 kun qoldi");
    expect(left("2026-12-26T19:00:00.000Z")).toBe("Bugun oxirgi kun");
    expect(left("2026-12-27T18:59:59.999Z")).toBe("Bugun oxirgi kun");
  });

  it.each([
    [1, "Остался 1 день"],
    [3, "Осталось 3 дня"],
    [5, "Осталось 5 дней"],
    [11, "Осталось 11 дней"],
    [21, "Остался 21 день"],
  ])("uses the right Russian form for %i", (days, text) => {
    expect(timeLeft(new Date(endsAt.getTime() - 1 - days * 86_400_000), endsAt, "ru")).toBe(text);
  });
});

describe("home and about", () => {
  it("home has the search form, categories, promotions and contacts", async () => {
    const html = await page("/uz");
    expect(html).toContain('action="/uz/stores"');
    expect(html).toContain('href="/uz/stores?category=shoes"');
    expect(html).toContain("Yangi yil bayrami");
    expect(html).toContain("Maxtumquli ko&#x27;chasi");
    expect(html).toContain('href="tel:+998555000507"');
    // The number and the bot are links themselves; buttons do not repeat them, and the note about the demo is in the footer.
    const contacts = html.slice(html.indexOf('<dl class="contacts">'), html.indexOf("</main>"));
    expect(contacts.match(/href="tel:/g)).toHaveLength(1);
    expect(contacts.match(/href="https:\/\/t\.me\//g)).toHaveLength(1);
    expect(contacts).not.toContain("button-main");
    expect(html.slice(html.indexOf('class="site-footer"'))).toContain("topilgan savdo markazi");
  });

  it("the promotions open with an event of the mall, not with a promotion of a shop", async () => {
    const opening = async () => {
      const html = await page("/uz");
      const start = Number(html.match(/promotions-large" data-start="(\d+)"/)![1]);
      const titles = [...html.matchAll(/<article class="promotion">[\s\S]*?<h3>(?:<a [^>]+>)?([^<]+)</g)].map(([, title]) => title);
      return titles[start];
    };
    expect(await opening()).toBe("Oilaviy dam olish kunlari");
    // When it is over, the next event takes its place.
    const family = { "title.uz": "Oilaviy dam olish kunlari" };
    await Promotion.updateOne(family, { isActive: false });
    expect(await opening()).toBe("Juma oqshomi");
    await Promotion.updateOne(family, { isActive: true });
  });

  it("home opens with Starbucks between BlackBerry and Gucci, and shows every store with a promotion", async () => {
    const html = await page("/uz");
    const found = cards(html);
    expect(found).toHaveLength(8);
    expect(found).not.toContain("nike");

    const all = await page("/uz/stores");
    const promoted = [...all.matchAll(/<li class="card">.*?<\/li>/gs)]
      .filter(([card]) => !/data-optional="promotion" hidden/.test(card))
      .flatMap(([card]) => cards(card));
    expect(promoted.length).toBeGreaterThan(0);
    expect(found).toEqual(expect.arrayContaining(promoted));
    // The carousel starts at the third card.
    expect(html).toContain('data-start="2"');
    expect(found.slice(1, 4)).toEqual(["blackberry", "starbucks", "gucci"]);
    // The buttons need the script, so the page itself keeps them hidden.
    expect(html).toContain('<div class="carousel-buttons" hidden>');
  });

  it("home has the building video, but not for a mall with its own picture", async () => {
    expect(await page("/uz")).toContain('data-video="/video/mall.mp4?v&#x3D;dev" data-video-small="/video/mall-small.mp4?v&#x3D;dev"');
    for (const file of ["mall", "mall-small"]) {
      const video = await request(app).get(`/video/${file}.mp4`).set("Range", "bytes=0-99");
      // iPhones play a video only from a server that can send a part of it.
      expect(video.status).toBe(206);
    }

    const { heroImageUrl } = (await MallSettings.findOne().lean())!;
    await MallSettings.updateOne({}, { heroImageUrl: "/img/own.webp" });
    try {
      expect(await page("/uz")).not.toContain("data-video");
    } finally {
      await MallSettings.updateOne({}, { heroImageUrl });
    }
  });

  it("about shows the address and hours", async () => {
    const html = await page("/ru/about");
    expect(html).toContain("улица Махтумкули");
    expect(html).toContain("Ежедневно 10:00–22:00");
  });

  it("about has call and Telegram buttons", async () => {
    const html = await page("/uz/about");
    expect(html).toContain('href="tel:+998555000507"');
    expect(html).toContain('href="https://t.me/MohirMall_bot"');
    expect(html).toContain("@MohirMall_bot");
  });

  it("work before the mall details and promotions are filled in", async () => {
    await MallSettings.deleteMany();
    await Promotion.deleteMany();
    await page("/uz");
    await page("/uz/about");
    expect(await page("/uz/promotions")).toContain("faol aksiya yo&#x27;q");
    await page("/uz/stores/chanel");
    await seedDemo();
  });
});

describe("shared layout", () => {
  it("switches the language on the same page and keeps the filters", async () => {
    expect(await page("/uz/stores?q=chanel&floor=1")).toMatch(/href="\/ru\/stores\?q(=|&#x3D;)chanel&amp;floor(=|&#x3D;)1" lang="ru"/);
    expect(await page("/ru/stores/gucci")).toContain('href="/uz/stores/gucci" lang="uz"');
    expect(await page("/xx", 404)).toContain('href="/ru" lang="ru"');
  });

  it("tells Telegram that the page is ready, without waiting for pictures or other files", async () => {
    const html = await page("/uz");
    const script = /<script>((?:(?!<\/script>)[\s\S])*web_app_ready[\s\S]*?)<\/script>/.exec(html)![1]!;
    const run = (window: object) =>
      new Function("window", "requestAnimationFrame", script)(window, (callback: () => void) => callback());
    const events: string[][] = [];
    run({ TelegramWebviewProxy: { postEvent: (...event: string[]) => events.push(event) } });
    expect(events).toEqual([["web_app_ready", '""']]);

    // Telegram Web shows the site in a frame.
    const messages: string[][] = [];
    run({ parent: { postMessage: (...message: string[]) => messages.push(message) } });
    expect(messages).toEqual([['{"eventType":"web_app_ready","eventData":""}', "https://web.telegram.org"]]);

    // An ordinary browser: nothing happens and nothing breaks.
    const browser: { parent?: object } = {};
    browser.parent = browser;
    expect(() => run(browser)).not.toThrow();
  });

  it("has frost in the corners of the banner in the snow season, and every picture exists", async () => {
    const corners = [...(await page("/uz")).matchAll(/url\((\/img\/frost-\w+\.webp)\?v/g)].map((match) => match[1]!);
    expect(corners).toHaveLength(4);
    for (const picture of corners) expect(existsSync(`public${picture}`), picture).toBe(true);
  });

  it("carries its styles inside the page, so nothing has to be fetched before the first drawing", async () => {
    const html = await page("/uz");
    expect(html).toMatch(/<style>[^<]*\.hero \{/);
    expect(html).not.toContain('rel="stylesheet"');
  });

  it("lets Vercel keep shopper pages, but not searches, errors, the API or the health check", async () => {
    const kept = async (path: string) => (await request(app).get(path)).headers["vercel-cdn-cache-control"];
    for (const path of ["/uz", "/ru/stores?floor=1", "/uz/stores/gucci", "/ru/promotions", "/uz/about"]) {
      expect(await kept(path), path).toBe("max-age=60, stale-while-revalidate=86400");
    }
    for (const path of ["/", "/uz/stores?q=gucci", "/uz/stores/none", "/uz/nothing", "/api/search?q=gucci&lang=uz", "/health"]) {
      expect(await kept(path), path).toBeUndefined();
    }
    expect((await request(app).get("/uz/stores/none")).headers["cache-control"]).toBe("no-store");
  });

  it("says the full name of the mall in the title of the home page, also to screen readers", async () => {
    const title = async (path: string) =>
      /<h1>([\s\S]*?)<\/h1>/.exec(await page(path))![1]!.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    expect(await title("/uz")).toBe("Mohir Mall Savdo markazi");
    expect(await title("/ru")).toBe("Mohir Mall Торговый центр");
  });

  it("marks the current page in the header menu, the home page too", async () => {
    const home = await page("/ru");
    expect(home).toContain('<a href="/ru" aria-current="page">Главная</a>');
    expect(home).not.toContain('<a href="/ru/stores" aria-current');
    const stores = await page("/uz/stores");
    expect(stores).toContain('<a href="/uz">Asosiy</a>');
    expect(stores).toContain('<a href="/uz/stores" aria-current="true">Do&#x27;konlar</a>');
  });

  it("tells search engines the main address and the other language", async () => {
    const html = await page("/ru/stores?q=chanel");
    expect(html).toContain('<link rel="canonical" href="https://mall.example/ru/stores">');
    expect(html).toContain('hreflang="uz" href="https://mall.example/uz/stores">');
    expect(html).toContain("<title>Магазины | Mohir Mall</title>");
    expect(html).toContain('<meta name="description" content="Магазины Mohir Mall');
    expect(html).toContain('<meta property="og:title" content="Магазины | Mohir Mall">');
    expect(html).toContain('<meta property="og:url" content="https://mall.example/ru/stores">');
    expect(html).toContain('<meta property="og:image" content="https://mall.example/img/share.jpg">');
    expect(await page("/ru/stores/none", 404)).not.toContain("canonical");
  });

  it("has snow and its pause button on every page, and neither after the season", async () => {
    for (const path of ["/uz", "/uz/stores", "/ru/stores/gucci", "/ru/promotions", "/uz/about"]) {
      const html = await page(path);
      expect(html).toContain('src="/js/snow.js"');
      expect(html).toMatch(/<div class="header-end">.*?data-pause="[^"]+"/s);
    }
    app.locals.snow = false;
    try {
      const html = await page("/uz/stores");
      expect(html).not.toContain("snow.js");
      expect(html).not.toContain('data-pause="');
      // The way on the map moves all year, so its page keeps the button.
      expect(await page("/uz/map")).toMatch(/<div class="header-end">.*?data-pause="[^"]+"/s);
    } finally {
      app.locals.snow = true;
    }
  });

  it("answers a path of thousands of slashes quickly", async () => {
    const start = performance.now();
    await page(`/uz/${"/".repeat(14_000)}x`, 404);
    // It took over 500 ms before the fix.
    expect(performance.now() - start).toBeLessThan(300);
  });

  it("shows an error page for a bad request to a static file", async () => {
    const response = await request(app).get("/css/main.css").set("Range", "bytes=99999999-");
    expect(response.status).toBe(416);
    expect(response.text).not.toContain("node_modules");
  });

  it("does not accept a script as a mall link", async () => {
    const mall = await MallSettings.findOne().orFail();
    for (const mapUrl of ["javascript:alert(1)", "https://google.com.evil.example/maps", "https://yandex.uz.evil.example"]) {
      await expect(mall.set({ mapUrl }).validate()).rejects.toThrow("mapUrl");
    }
    await mall.set({ mapUrl: "https://yandex.uz/maps/?text=mall" }).validate();
  });

  it("has the robot on every page, and each of its answers leads to a real place", async () => {
    expect(existsSync("public/img/robot.webp")).toBe(true);
    for (const path of ["/ru/stores/gucci", "/uz/map"]) expect(await page(path), path).toContain('<details class="helper">');
    // On the home page it waits for the first scrolling (helper.js).
    expect(await page("/uz")).toContain('<details class="helper" data-late>');
    for (const lang of ["uz", "ru"]) {
      const html = (await page(`/${lang}`)).replaceAll("&#x3D;", "=").replaceAll("&amp;", "&");
      const panel = html.slice(html.indexOf('<nav class="helper-panel"'), html.indexOf("</details>"));
      const [bot, ...links] = [...panel.matchAll(/href="([^"#]+)(#map)?"/g)].map(([, link]) => link!);
      // Telegram comes first, with the address from the mall settings.
      expect(bot).toBe("https://t.me/MohirMall_bot");
      expect(links).toHaveLength(5);
      for (const link of links) {
        const answer = (await page(link)).replaceAll("&#x3D;", "=");
        // The room is really marked on the map.
        if (link.includes("room=")) expect(answer).toMatch(new RegExp(`<a class="room"[^>]*${link.split("&")[1]}"[^>]*aria-current="true"`));
      }
    }
  });

  it("has the map in the menu of every page", async () => {
    expect(await page("/uz")).toContain('href="/uz/map"');
  });
});

it("shows the way to the admin panel once, before the languages, on the home page only", async () => {
  for (const [lang, name] of [["uz", "Admin panel"], ["ru", "Админ-панель"]]) {
    const html = (await request(app).get(`/${lang}`)).text;
    expect(html).toContain(`href="/admin" rel="nofollow" aria-label="${name}"`);
    expect(html.match(/href="\/admin"/g)).toHaveLength(1);
    expect(html.indexOf('href="/admin"')).toBeLessThan(html.indexOf('id="switch"'));
    expect((await request(app).get(`/${lang}/stores`)).text).not.toContain('href="/admin"');
  }
});

it("marks the language of the page on the switch and links to the same page in the other one", async () => {
  expect(await page("/uz/stores?floor=1")).toMatch(/<span aria-current="true">uz<\/span>\s*<a id="switch" href="\/ru\/stores\?floor(=|&#x3D;)1" lang="ru" hreflang="ru" aria-label="ru, Русский">ru<\/a>/);
  expect(await page("/ru")).toMatch(/<span aria-current="true">ru<\/span>\s*<a id="switch" href="\/uz" lang="uz"/);
});
