import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { navPoints } from "../../src/lib/navPoints.js";
import { Store } from "../../src/models/index.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
app.locals.qrNav = true;
let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(() => stop());

async function page(query = "", lang = "uz", from = app) {
  const response = await request(from).get(`/${lang}/journey${query}`);
  expect(response.status, query).toBe(200);
  // Without the head and the language link, which repeats the address as it is.
  return response.text.slice(response.text.indexOf('id="content"')).replaceAll("&#x3D;", "=").replaceAll("&amp;", "&").replaceAll("&#x27;", "'");
}
const order = (html: string) => [...html.slice(html.indexOf("<ol>")).split("</ol>")[0]!.matchAll(/<p><a href="[^"]*\/stores\/([a-z0-9-]+)"/g)].map((match) => match[1]);
const button = (html: string) => html.match(/<a class="button button-main" href="([^"]+)" data-step>/)?.[1]?.replace("/uz/journey", "");
const openFloor = (html: string) => html.match(/map-floors.*?aria-current="true">([^<]+)</s)?.[1];
const marked = (html: string) => (html.match(/class="qr-place"/g) ?? []).length;
const UNKNOWN = "Bu QR kod nuqtasi topilmadi";

describe("the address in a QR code", () => {
  const scan = (id: string, language = "uz") => request(app).get(`/q/${id}`).set("Accept-Language", language);

  it("opens the place in the language of the phone, and no copy of the answer is kept", async () => {
    for (const { id } of navPoints) expect((await scan(id)).headers.location).toBe(`/uz/journey?at=${id}`);
    const russian = await scan("2-01", "ru-RU,ru;q=0.9,en;q=0.5");
    expect(russian.status).toBe(302);
    expect(russian.headers.location).toBe("/ru/journey?at=2-01");
    expect(russian.headers["cache-control"]).toBe("no-store");
    expect(russian.headers.vary).toContain("Accept-Language");
    expect((await scan("2-01", "de")).headers.location).toBe("/uz/journey?at=2-01");
  });

  it("never sends the visitor anywhere else, whatever stands in the code", async () => {
    for (const id of ["9-99", "1-1", "z-1-02", "%2F%2Fevil.example", "https:%2F%2Fevil.example", "1-01%0d%0aSet-Cookie:x=1", "constructor", "__proto__", "%3Cscript%3E"]) {
      const { status, headers } = await scan(id);
      expect([status, headers.location, headers["set-cookie"]], id).toEqual([302, "/uz/journey?at=0", undefined]);
    }
    expect((await scan("%E0%A4%A")).status).toBe(400);
  });

  it("opens the plain map while the feature is off: the codes stay on the walls", async () => {
    const off = createApp();
    expect((await request(off).get("/q/1-03")).headers.location).toBe("/uz/map");
    expect((await request(off).get("/q/9-99")).headers.location).toBe("/uz/map");
    const html = await page("?stores=gucci,nike&at=2-01&where=1", "uz", off);
    expect(html).not.toMatch(/qr-|at=2-01|where=/);
    expect(html).toBe(await page("?stores=gucci,nike", "uz", off));
    expect(await page("?at=9-99", "uz", off)).not.toContain(UNKNOWN);
  });
});

describe("the marked place", () => {
  it("shows every point on its own floor in both languages, before any store is chosen", async () => {
    for (const { id, floor } of navPoints) {
      const html = await page(`?at=${id}`);
      expect(openFloor(html), id).toBe(floor === "floor-1" ? "1-qavat" : "2-qavat");
      // One in the wide drawing, one in that of the phone.
      expect(marked(html), id).toBe(2);
      expect(html).toContain("Siz belgilagan joy");
      expect(button(html)).toBe(`?at=${id}&edit=1`);
      expect(html).toContain("data-nowhere");
      const russian = await page(`?at=${id}`, "ru");
      expect(russian).toContain("Отмеченное место");
      expect(russian).not.toMatch(/Siz belgilagan|undefined|\[object/);
    }
  });

  it("goes on into the form for the stores, also without JavaScript", async () => {
    expect(await page("?at=2-03&edit=1")).toContain('name="at" value="2-03"');
    expect(await page("?at=0&edit=1")).not.toContain('name="at"');
  });

  it("begins the way there: another place, another order", async () => {
    const from = async (id: string) => order(await page(`?stores=gucci,lego,prada&at=${id}`));
    expect(await from("1-01")).toEqual(["gucci", "prada", "lego"]);
    expect((await from("1-04"))[0]).toBe("lego");
    // Up on the second floor its stores come first.
    expect(order(await page("?stores=gucci,nike&at=2-01"))).toEqual(["nike", "gucci"]);
    expect(order(await page("?stores=gucci,nike&at=1-01"))).toEqual(["gucci", "nike"]);
  });

  it("leads to the other floor by an escalator or a lift, and keeps the place", async () => {
    const down = await page("?stores=gucci&at=2-03");
    expect(openFloor(down)).toBe("2-qavat");
    expect(down).toMatch(/[12]-eskalator yoki lift orqali/);
    expect(button(down)).toBe("?stores=gucci&at=2-03&floor=1");
    const there = await page(button(down));
    expect(openFloor(there)).toBe("1-qavat");
    expect(marked(there)).toBe(0);
  });

  it("a new scan keeps the visited stores and plans only the rest", async () => {
    const html = await page("?stores=gucci,lego,nike&done=gucci&at=1-04");
    expect(order(html)).toEqual(["gucci", "lego", "nike"]);
    // The place is newer than the last visit; after the next visit the store is.
    const next = button(html)!;
    expect(next).toBe("?stores=gucci,lego,nike&done=gucci,lego");
    expect(marked(await page(next))).toBe(0);
  });

  it("can be a store beside the visitor, but only an open one", async () => {
    const lego = await Store.findOne({ slug: "lego" }).orFail();
    const html = await page(`?stores=gucci&at=${lego.zoneId}`);
    expect(marked(html)).toBe(2);
    expect(html).toContain("LEGO yonida");
    // An empty zone, a store of nowhere.
    for (const zone of ["z-1-07", "z-9-99"]) expect(await page(`?stores=gucci&at=${zone}`), zone).toContain(UNKNOWN);
    await lego.updateOne({ isActive: false });
    expect(await page(`?stores=gucci&at=${lego.zoneId}`)).toContain(UNKNOWN);
    await lego.updateOne({ isActive: true });
  });

  it("an unknown place asks where the visitor is, and never harms the way", async () => {
    for (const at of ["0", "9-99", "%3Cscript%3Ealert(1)%3C/script%3E", "1-01&at=1-02"]) {
      const html = await page(`?at=${at}`);
      expect(html, at).toContain(UNKNOWN);
      expect(html).toContain("Hozir qayerdasiz?");
      expect(html).not.toContain("<script>alert");
    }
    const way = await page("?stores=gucci,lego&from=1&at=9-99");
    expect(way).toContain(UNKNOWN);
    expect(order(way)).toEqual(order(await page("?stores=gucci,lego&from=1")));
    expect(way).not.toContain("at=9-99");
  });
});

describe("marking the place by hand", () => {
  it("lists the points of both floors and keeps the journey", async () => {
    const html = await page("?stores=gucci,lego&done=gucci&where=1");
    for (const { id } of navPoints) expect(html).toContain(`href="/uz/journey?stores=gucci,lego&done=gucci&at=${id}"`);
    expect(await page("?where=1")).toContain('href="/uz/journey?at=1-01"');
    // The current one is marked.
    expect(await page("?at=2-02&where=1")).toMatch(/data-place="2-02" aria-current="true"/);
  });

  it("offers every store of the floor in the drawing", async () => {
    const html = await page("?stores=gucci&where=map&floor=2");
    const upstairs = await Store.find({ zoneId: /^z-2/, isActive: true });
    const phone = html.slice(html.indexOf('plan-phone"')).split("</svg>")[0]!;
    expect((phone.match(/data-place="z-2-\d\d"/g) ?? [])).toHaveLength(upstairs.length);
    expect(phone).toContain(`href="/uz/journey?stores=gucci&at=${upstairs[0]!.zoneId}"`);
    expect(phone).not.toContain('aria-hidden="true"');
    expect(phone).not.toContain("<polyline");
    expect(await page("?where=map")).toContain("Yoningizdagi do'konni bosing");
  });
});

it("search engines do not read the codes", async () => {
  expect((await request(app).get("/robots.txt")).text).toContain("Disallow: /q/");
});

it("the button of the map has the scanner, only while the feature is on", async () => {
  const map = async (from: typeof app, query = "") => (await request(from).get(`/ru/map${query}`).expect(200)).text.replaceAll("&#x3D;", "=").replaceAll("&amp;", "&");
  const html = await map(app);
  // One button "I am here", not two.
  expect(html.match(/class="map-here"/g)).toHaveLength(1);
  expect(html).not.toContain("qr-chip");
  expect(html).toMatch(/data-scan hidden/);
  expect(html).toContain("map-phone");
  expect(html).toContain('id="camera"');
  expect(await map(createApp())).not.toMatch(/data-scan|map-phone|qr\.css|id="camera"/);
  // The journey begins at the same place; without the feature it would not know it.
  for (const at of ["1-03", "z-1-03", "r-1-bank"]) {
    expect(await map(app, `?at=${at}`)).toContain(`href="/ru/journey?at=${at}"`);
    expect((await request(app).get(`/ru/journey?at=${at}`)).text, at).toContain("data-nowhere");
  }
  expect(await map(createApp(), "?at=z-1-03")).not.toContain("journey?at=");
});

it("the way on the map begins at the code itself, on both drawings", async () => {
  for (const { id, floor, spot } of navPoints) {
    const store = floor === "floor-1" ? "chicco" : "nike";
    const html = (await request(app).get(`/uz/map?store=${store}&at=${id}`).expect(200)).text.replaceAll("&#x3D;", "=");
    for (const { x, y } of [spot.wide, spot.phone]) {
      expect(html, id).toContain(`<g class="here" transform="translate(${x} ${y})" aria-hidden="true">`);
      expect(html, id).toContain(`<polyline points="${x},${y} `);
    }
  }
});
