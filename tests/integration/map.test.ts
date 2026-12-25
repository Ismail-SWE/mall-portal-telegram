import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { Store } from "../../src/models/index.js";
import { mapZones } from "../fixtures/map-zones.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
const CACHE = "vercel-cdn-cache-control";
let stop: () => Promise<void>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
});
afterAll(() => stop());

async function page(path: string, status = 200) {
  const response = await request(app).get(path);
  expect(response.status).toBe(status);
  // The template engine writes "=" in an address as a code; browsers read both the same way.
  return response.text.replaceAll("&#x3D;", "=");
}

const drawing = (html: string) => html.slice(html.indexOf('<svg class="plan"'), html.indexOf('<div class="map-zoom"'));
const placesOf = (html: string) => [...drawing(html).matchAll(/<a class="place" [^>]*>/g)].map(([tag]) => tag);
const attribute = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
// [store, zone] of every highlighted place.
const chosen = (html: string) =>
  placesOf(html)
    .filter((tag) => tag.includes("aria-current"))
    .map((tag) => [attribute(tag, "data-store"), attribute(tag, "data-zone")]);
const openFloor = (html: string) => html.match(/map\?floor=(\d)" aria-current="true"/)?.[1];
const pinHidden = (html: string) => /class="map-pin"[^>]* hidden/.test(html);

describe("stores on the map", () => {
  it("the hand-written list covers every demo store", async () => {
    expect((await Store.find().lean()).map((store) => store.slug).sort()).toEqual(Object.keys(mapZones).sort());
  });

  it.each(Object.entries(mapZones))("%s: its floor opens and only its place is highlighted", async (slug, [floor, zone]) => {
    const html = await page(`/uz/map?store=${slug}`);
    expect(openFloor(html)).toBe(String(floor));
    expect(chosen(html)).toEqual([[slug, zone]]);
    expect(pinHidden(html)).toBe(false);
  });

  it("each floor shows its own stores and the free places", async () => {
    for (const floor of [1, 2]) {
      const html = await page(`/ru/map?floor=${floor}`);
      const expected = Object.entries(mapZones).filter(([, [number]]) => number === floor);
      expect(placesOf(html).map((tag) => [attribute(tag, "data-store"), attribute(tag, "data-zone")]).sort()).toEqual(
        expected.map(([slug, [, zone]]) => [slug, zone]).sort(),
      );
      expect(drawing(html).match(/class="place-free"/g)).toHaveLength(14 - expected.length);
    }
  });
});

describe("a visitor who has not chosen anything", () => {
  it("sees Chanel chosen, with the way, the pin and the details, at the plain address", async () => {
    for (const path of ["/uz/map", "/ru/map", "/uz/map?floor=1"]) {
      const html = await page(path);
      expect(chosen(html), path).toEqual([["chanel", mapZones.chanel![1]]]);
      expect(pinHidden(html), path).toBe(false);
      expect(html.slice(html.indexOf('id="map-store"'), html.indexOf("<template"))).toContain("<h2>Chanel</h2>");
    }
  });

  it("sees the hint on the other floor, where Chanel is not", async () => {
    const html = await page("/uz/map?floor=2");
    expect(chosen(html)).toEqual([]);
    expect(pinHidden(html)).toBe(true);
    expect(html).toContain("Joy tanlanmagan");
  });

  it("sees the hint when Chanel has closed", async () => {
    await Store.updateOne({ slug: "chanel" }, { isActive: false });
    const html = await page("/uz/map");
    await Store.updateOne({ slug: "chanel" }, { isActive: true });
    expect(chosen(html)).toEqual([]);
    expect(html).toContain("Joy tanlanmagan");
  });
});

describe("address of the map", () => {
  it("opens the first floor when none or an unknown one is given", async () => {
    for (const query of ["", "?floor=9", "?floor=x", "?floor=1&floor=2", "?store="]) {
      expect(openFloor(await page(`/uz/map${query}`)), query).toBe("1");
    }
  });

  it("the store's real floor wins over the floor in the address", async () => {
    const html = await page("/uz/map?floor=1&store=nike");
    expect(openFloor(html)).toBe("2");
    expect(chosen(html)).toEqual([["nike", "z-2-02"]]);
  });

  it("changing the floor drops the chosen store, changing the language keeps it", async () => {
    const html = await page("/uz/map?store=nike");
    expect(html).toContain('href="/uz/map?floor=1"');
    expect(html).toContain('id="switch" href="/ru/map?store=nike"');
  });

  it("an unknown or impossible store highlights nothing and says so", async () => {
    for (const query of ["store=no-such-store", "store=%3Cscript%3E", "store=a&store=b"]) {
      const html = await page(`/uz/map?${query}`, 404);
      expect(chosen(html), query).toEqual([]);
      expect(html).toContain("data-missing");
    }
  });
});

describe("other rooms", () => {
  it("each floor shows its own rooms, in the drawing and in the list, and each of them can be chosen", async () => {
    const first = await page("/uz/map?floor=1");
    const second = await page("/uz/map?floor=2");
    expect(first).toContain("Dorixona</a></li>");
    expect(first).not.toContain("Sport zal");
    expect(second).toContain("Sport zal</a></li>");
    expect(first.match(/class="room"/g)).toHaveLength(25);
    expect(second.match(/class="room"/g)).toHaveLength(23);
    // Two toilets upstairs, one line in the list.
    expect(second.match(/Hojatxona<\/a><\/li>/g)).toHaveLength(1);
  });

  it("a chosen room is marked alone, with its own way and details", async () => {
    const html = await page("/uz/map?floor=1&room=bank");
    const marked = [...drawing(html).matchAll(/<a [^>]*aria-current="true"[^>]*>/g)].map(([tag]) => tag);
    expect(marked).toHaveLength(1);
    expect(marked[0]).toContain("room=bank");
    expect(html).toContain(`<polyline points="${attribute(marked[0]!, "data-route")}"/>`);
    expect(pinHidden(html)).toBe(false);
    // The bank stands exactly in the middle: the circle must be at the entrance where the line begins.
    const [x, y] = attribute(marked[0]!, "data-route")!.split(/[ ,]/);
    expect(html).toContain(`<circle cx="${x}" cy="${y}" r="13"/>`);
    expect(html.slice(html.indexOf('id="map-store"'))).toMatch(/^[\s\S]{0,900}<h2>Bank va bankomat<\/h2>/);
    expect(html).toContain('id="switch" href="/ru/map?floor=1&amp;room=bank"');
  });

  it("an unknown room marks nothing, and a store in the address wins", async () => {
    for (const room of ["gym", "no-such-room", "%3Cscript%3E"]) expect(pinHidden(await page(`/uz/map?floor=1&room=${room}`)), room).toBe(true);
    const html = await page("/uz/map?store=dior&room=bank");
    expect(chosen(html).map(([slug]) => slug)).toEqual(["dior"]);
    expect(drawing(html).match(/aria-current="true"/g)).toHaveLength(1);
  });
});

describe("the way to the store", () => {
  it("is drawn to the chosen store, from the entrance or from the escalators", async () => {
    const first = await page("/uz/map?store=dior");
    const [, route] = drawing(first).match(/data-store="dior"[^>]* data-route="([^"]+)"/)!;
    expect(first).toContain(`<polyline points="${route}"/>`);
    expect(first).toMatch(/class="legend-route">Kirishdan/);
    expect(await page("/uz/map?store=starbucks")).toMatch(/class="legend-route">Eskalatordan/);
  });

  it("is hidden until a store is chosen", async () => {
    const html = await page("/uz/map?floor=2");
    expect(html).toContain('<g class="route" aria-hidden="true" hidden>');
    expect(html).toContain('class="legend-route" hidden');
  });
});

describe("ways to the map", () => {
  it("the catalogue and the store page lead to the store's own place", async () => {
    const catalogue = await page("/uz/stores");
    for (const slug of Object.keys(mapZones)) expect(catalogue).toContain(`href="/uz/map?store=${slug}" data-map`);
    expect(await page("/ru/stores/dior")).toContain('href="/ru/map?store=dior"');
  });

  it("live search knows the address too", async () => {
    const { body } = await request(app).get("/api/search?q=dior&lang=ru");
    expect(body.stores[0].mapUrl).toBe("/ru/map?store=dior");
  });

  it("the menu marks the map as the current page", async () => {
    expect((await page("/uz/map")).match(/href="\/uz\/map" aria-current="true"/g)).toHaveLength(2);
  });
});

describe("the map on the home page", () => {
  it("has its place right under the stores, with a link for a browser without JavaScript", async () => {
    const html = await page("/uz");
    const [stores, map, promotions] = ["/uz/stores\">Barcha", 'data-map="/uz/map"', "/uz/promotions\">Barcha"].map((text) => html.indexOf(text));
    expect(stores).toBeGreaterThan(0);
    expect(map).toBeGreaterThan(stores!);
    expect(promotions).toBeGreaterThan(map!);
    expect(html).toContain('<a class="button" href="/uz/map">');
    // The home page is kept for a day, so no place of a store may be written in it.
    expect(html).not.toContain("data-zone");
  });

  it("finds on the map page every part that home-map.js takes", async () => {
    const html = await page("/ru/map");
    for (const part of ['class="map-floors"', 'class="map"', "template data-details=", 'script src="/vendor/panzoom']) expect(html).toContain(part);
  });
});

describe("fresh data", () => {
  it("Vercel keeps the map for a minute and never longer", async () => {
    expect((await request(app).get("/uz/map?floor=2")).headers[CACHE]).toBe("max-age=60");
  });

  it("a wrong store is not kept at all", async () => {
    const { headers } = await request(app).get("/uz/map?store=no-such-store");
    expect(headers[CACHE]).toBeUndefined();
    expect(headers["cache-control"]).toBe("no-store");
  });

  it("a store that moved, closed or got a new phone is right in the next answer", async () => {
    await Store.updateOne({ slug: "gucci" }, { zoneId: "z-1-07", phone: "+998901112233" });
    const moved = await page("/uz/map?store=gucci");
    expect(chosen(moved)).toEqual([["gucci", "z-1-07"]]);
    expect(moved).toContain('href="tel:+998901112233"');

    await Store.updateOne({ slug: "gucci" }, { isActive: false });
    expect(chosen(await page("/uz/map?store=gucci", 404))).toEqual([]);
    expect(await page("/uz/map?floor=1")).not.toContain('data-store="gucci"');
  });

  it("shows a name from the database as text, not as HTML", async () => {
    await Store.updateOne({ slug: "lego" }, { "name.uz": "<b>LEGO</b>" });
    const html = await page("/uz/map?store=lego");
    expect(html).not.toContain("<b>LEGO");
    expect(html).toContain("&lt;b&gt;LEGO");
  });
});
