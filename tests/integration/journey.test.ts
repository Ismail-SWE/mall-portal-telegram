import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(() => stop());

async function page(query = "", lang = "uz") {
  const response = await request(app).get(`/${lang}/journey${query}`);
  expect(response.status, query).toBe(200);
  // The template engine writes some signs of an address as codes; browsers read both the same way.
  return response.text.replace(/<style>.*?<\/style>/s, "").replaceAll("&#x3D;", "=").replaceAll("&amp;", "&").replaceAll("&#x27;", "'");
}
// The names of the list, in the order of the way.
const order = (html: string) => [...html.slice(html.indexOf("<ol>")).split("</ol>")[0]!.matchAll(/<p><a href="[^"]*\/stores\/([a-z0-9-]+)"/g)].map((match) => match[1]);
// The numbers in one drawing, from left to right as they stand in it.
const marks = (html: string, shape: string) =>
  [...html.slice(html.indexOf(`plan-${shape}"`)).split("</svg>")[0]!.matchAll(/<text y="-16">(\d)</g)].map((match) => match[1]).sort();
const button = (html: string) => html.match(/<a class="button button-main" href="([^"]+)" data-step>/)?.[1]?.replace("/uz/journey", "");
const link = (html: string, label: string) => html.match(new RegExp(`href="/uz/journey([^"]+)" data-step aria-label="${label}"`))?.[1];
const ways = (html: string) => (html.match(/<g class="route"><polyline/g) ?? []).length;
const openFloor = (html: string) => html.match(/map-floors.*?aria-current="true">([^<]+)</s)?.[1];

describe("choosing the stores", () => {
  it("offers every open store, by category, in both languages", async () => {
    for (const lang of ["uz", "ru"]) {
      const html = await page("", lang);
      expect(html.match(/name="stores"/g)).toHaveLength(await Store.countDocuments({ isActive: true }));
      expect(html.match(/<fieldset>/g)).toHaveLength(6);
    }
  });

  it("reads the ticked boxes of the plain form too, without JavaScript", async () => {
    expect(order(await page("?stores=lego&stores=gucci&stores=prada&from=1"))).toEqual(["gucci", "prada", "lego"]);
  });

  it("keeps the choice when the stores are changed on the way", async () => {
    const html = await page("?stores=gucci,lego&done=gucci&from=2&edit=1");
    expect([...html.matchAll(/value="([a-z-]+)" checked/g)].map((match) => match[1]).sort()).toEqual(["gucci", "lego"]);
    expect(html).toContain('name="done" value="gucci"');
    expect(html).toContain('name="from" value="2"');
  });
});

describe("the way", () => {
  it("on one floor: the same numbers in both drawings, and no switch of floors", async () => {
    const html = await page("?stores=lego,prada,gucci&from=1");
    expect(order(html)).toEqual(["gucci", "prada", "lego"]);
    for (const shape of ["wide", "phone"]) expect(marks(html, shape)).toEqual(["1", "2", "3"]);
    expect(html).not.toContain("map-floors");
    expect(html).toContain('class="journey-rest"');
  });

  it("begins at the entrance with the shorter way until the visitor names one", async () => {
    expect(await page("?stores=gucci")).toMatch(/from=1" data-step aria-current="true"/);
    expect(await page("?stores=geox")).toMatch(/from=2" data-step aria-current="true"/);
    expect(await page("?stores=geox&from=1")).toMatch(/from=1" data-step aria-current="true"/);
  });

  it("on two floors: first the way to the escalators, then the other floor, then the visit", async () => {
    const first = await page("?stores=gucci,nike&done=gucci&from=1");
    expect(openFloor(first)).toBe("1-qavat");
    expect(first).toMatch(/[12]-eskalator yoki lift orqali/);
    expect(button(first)).toBe("?stores=gucci,nike&done=gucci&from=1&floor=2");

    const second = await page(button(first));
    expect(openFloor(second)).toBe("2-qavat");
    expect(ways(second)).toBe(2);
    expect(button(second)).toBe("?stores=gucci,nike&done=gucci,nike&from=1");
    expect(await page(button(second))).toContain("Sayohat yakunlandi");
  });

  it("follows the whole journey: each visited store leaves the way, the rest keeps its order", async () => {
    let address: string | undefined = "?stores=safia,lego,nike,gucci&from=1";
    const planned = order(await page(address));
    const visited: (string | undefined)[] = [];
    for (let step = 0; step < 12; step++) {
      const html: string = await page(address);
      address = button(html);
      if (!address) break;
      expect(order(html)).toEqual(planned);
      visited.push(new URLSearchParams(address).get("done")?.split(",").at(-1));
    }
    expect([...new Set(visited.filter(Boolean))]).toEqual(planned);
  });

  it("is planned again when a store is removed or added, from the store that was visited last", async () => {
    const html = await page("?stores=gucci,prada,lego&done=gucci&from=1");
    const without = await page(link(html, "Prada do'konini olib tashlash"));
    expect(order(without)).toEqual(["gucci", "lego"]);
    expect(order(await page("?stores=gucci,prada,lego,dior&done=gucci&from=1"))).toHaveLength(4);
    // A visit can be taken back.
    expect(link(html, "Gucci: bormadim")).toBe("?stores=gucci,prada,lego&from=1");
  });

  it("a click on the wide drawing adds a store or takes it out, but never touches a visited one", async () => {
    const html = await page("?stores=gucci,lego&done=gucci&from=1");
    const drawn = (shape: string) => html.slice(html.indexOf(`plan-${shape}"`)).split("</svg>")[0]!;
    const steps = [...drawn("wide").matchAll(/<a href="\/uz\/journey([^"]+)" data-step tabindex="-1" aria-hidden="true">\s*<g class="journey-place/g)].map((match) => match[1]!);
    const choices = steps.map((step) => new URLSearchParams(step).get("stores"));
    expect(choices).toContain("gucci,lego,prada");
    expect(choices).toContain("gucci");
    expect(choices).not.toContain("lego");
    expect(order(await page(steps[choices.indexOf("gucci,lego,prada")]!)).sort()).toEqual(["gucci", "lego", "prada"]);
    // The drawing for a phone has the same links for a mouse in a narrow window (Telegram on a computer); journey.css closes them for a finger.
    expect(drawn("phone")).toContain("stores=gucci,lego,prada");
  });

  it("a floor whose last store was taken out still leads back to the other one", async () => {
    const html = await page("?stores=gucci,prada&done=gucci&from=1&floor=2");
    expect(openFloor(html)).toBe("2-qavat");
    expect(html).toContain('href="/uz/journey?stores=gucci,prada&done=gucci&from=1&floor=1"');
  });

  it("the drawing offers no ninth store", async () => {
    const full = "gucci,prada,lego,dior,chanel,adidas,chicco,ecco";
    const html = await page(`?stores=${full}&from=1`);
    const choices = [...html.matchAll(/<a href="\/uz\/journey([^"]+)" data-step tabindex="-1" aria-hidden="true">\s*<g class="journey-place/g)].map((match) => new URLSearchParams(match[1]).get("stores")!.split(",").length);
    // In both drawings.
    expect(choices).toHaveLength(16);
    expect(new Set(choices)).toEqual(new Set([7]));
  });

  it("can be ended early", async () => {
    const html = await page("?stores=gucci,prada&done=gucci&end=1");
    expect(html).toContain("Sayohat yakunlandi");
    expect(html).toContain("1 / 2");
  });

  it("the other language opens the same journey", async () => {
    const html = await page("?stores=gucci,nike&done=gucci&from=1");
    expect(html).toContain('id="switch" href="/ru/journey?stores=gucci,nike&done=gucci&from=1"');
    expect(await page("?stores=gucci,nike&done=gucci&from=1", "ru")).toContain("Следующий магазин");
  });
});

describe("the way to this page", () => {
  it("the home page and the map page link to it, in both languages", async () => {
    for (const path of ["/uz", "/ru", "/uz/map", "/ru/map"]) {
      const { text } = await request(app).get(path);
      expect(text, path).toMatch(new RegExp(`<a href="/${path.slice(1, 3)}/journey">`));
    }
  });
});

describe("wrong choices", () => {
  it("unknown and impossible names are left out, with a word about it", async () => {
    const html = await page("?stores=gucci,yoq-bunday&from=1");
    expect(order(html)).toEqual(["gucci"]);
    expect(html).toContain("marshrutdan olib tashlandi");
    // Nothing of it reaches the page or the database.
    expect(await page("?stores=<script>alert(1)</script>,$ne,Gucci")).not.toContain("alert(1)</script>,");
  });

  it("without a store left it goes back to choosing", async () => {
    for (const query of ["?stores=", "?stores=yoq", "?stores[$ne]=x", "?done=gucci", "?stores=%00"]) expect(await page(query), query).toContain('class="journey-choose"');
  });

  it("takes each store once and at most eight", async () => {
    expect(order(await page("?stores=gucci,gucci,prada"))).toHaveLength(2);
    const slugs = (await Store.find({ isActive: true }).lean()).map(({ slug }) => slug).slice(0, 12);
    const html = await page(`?stores=${slugs.join(",")}`);
    expect(order(html)).toHaveLength(8);
    expect(html).toContain("Faqat birinchi 8 ta");
  });

  it("a visited store that was never chosen does not count, nor an impossible floor or entrance", async () => {
    const html = await page("?stores=gucci,nike&done=prada&from=7&floor=9");
    expect(html).not.toContain('class="visited"');
    expect(openFloor(html)).toBe("1-qavat");
  });
});

describe("a store that the admin hides", () => {
  it("cannot be chosen and leaves a journey that is already open", async () => {
    await Store.updateOne({ slug: "prada" }, { isActive: false });
    const choice = await page();
    const html = await page("?stores=gucci,prada,lego&from=1");
    await Store.updateOne({ slug: "prada" }, { isActive: true });
    expect(choice).not.toContain('value="prada"');
    expect(order(html)).toEqual(["gucci", "lego"]);
    expect(html).toContain("marshrutdan olib tashlandi");
  });
});

it("the map page leads to it", async () => {
  expect((await request(app).get("/uz/map")).text).toContain('href="/uz/journey"');
});
