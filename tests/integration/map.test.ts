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

// The wide drawing; the one for a phone comes after it.
const drawing = (html: string, shape = "wide") => html.slice(html.indexOf(`<svg class="plan plan-${shape}"`)).split("</svg>")[0]!;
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
  it("sees Prada chosen, with the way from the first entrance, the pin and the details, at the plain address", async () => {
    for (const path of ["/uz/map", "/ru/map", "/uz/map?floor=1"]) {
      const html = await page(path);
      expect(chosen(html), path).toEqual([["prada", mapZones.prada![1]]]);
      expect(pinHidden(html), path).toBe(false);
      expect(html.slice(html.indexOf('id="map-store"'), html.indexOf("<template"))).toContain("<h2>Prada</h2>");
      // The second entrance is nearer to Prada; only the opening begins at the first one.
      const [, route] = drawing(html).match(/data-store="prada"[^>]* data-near="1" data-routes="([^"|]+)\|/)!;
      expect(html, path).toContain(`<polyline points="${route}"/>`);
      expect(html, path).toMatch(/data-from="1" aria-current="true"/);
    }
    expect(await page("/uz/map?store=prada")).toMatch(/data-from="2" aria-current="true"/);
    expect(await page("/uz/map?from=2")).toMatch(/data-from="2" aria-current="true"/);
  });

  it("sees the hint on the other floor, where Prada is not", async () => {
    const html = await page("/uz/map?floor=2");
    expect(chosen(html)).toEqual([]);
    expect(pinHidden(html)).toBe(true);
    expect(html).toContain("Joy tanlanmagan");
  });

  it("sees the hint when Prada has closed", async () => {
    await Store.updateOne({ slug: "prada" }, { isActive: false });
    const html = await page("/uz/map");
    await Store.updateOne({ slug: "prada" }, { isActive: true });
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

describe("the drawing for a phone", () => {
  it("has the same stores and rooms as the wide one, and the same choice", async () => {
    for (const query of ["store=dior", "store=nike", "floor=1&room=bank", "floor=2"]) {
      const html = await page(`/uz/map?${query}`);
      const links = (shape: string) => [...drawing(html, shape).matchAll(/<a class="(?:place|room)"[^>]*>/g)].map(([tag]) => [attribute(tag, "data-go"), attribute(tag, "data-near"), tag.includes("aria-current")]);
      expect(links("phone"), query).toEqual(links("wide"));
      expect(/class="map-pin"[^>]* hidden/.test(drawing(html, "phone")), query).toBe(query === "floor=2");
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
    for (const shape of ["wide", "phone"]) {
      expect(drawing(first, shape).match(/class="room"/g)).toHaveLength(25);
      expect(drawing(second, shape).match(/class="room"/g)).toHaveLength(23);
    }
    // Two toilets upstairs, one line in the list.
    expect(second.match(/Hojatxona<\/a><\/li>/g)).toHaveLength(1);
  });

  it("a chosen room is marked alone, with its own way and details", async () => {
    const html = await page("/uz/map?floor=1&room=bank");
    const marked = [...drawing(html).matchAll(/<a [^>]*aria-current="true"[^>]*>/g)].map(([tag]) => tag);
    expect(marked).toHaveLength(1);
    expect(marked[0]).toContain("room=bank");
    const way = attribute(marked[0]!, "data-routes")!.split("|")[Number(attribute(marked[0]!, "data-near"))]!;
    expect(html).toContain(`<polyline points="${way}"/>`);
    expect(pinHidden(html)).toBe(false);
    // The bank stands exactly in the middle: the circle must be at the entrance where the line begins.
    const [x, y] = way.split(/[ ,]/);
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
    const [, route] = drawing(first).match(/data-store="dior"[^>]* data-near="0" data-routes="([^"|]+)\|/)!;
    expect(first).toContain(`<polyline points="${route}"/>`);
    expect(first).toMatch(/class="legend-route"[^>]*>Kirishdan/);
    expect(await page("/uz/map?store=starbucks")).toMatch(/class="legend-route"[^>]*>Eskalatordan/);
  });

  it("begins at the entrance that the visitor chose, also without JavaScript", async () => {
    const lines = (html: string) => [...drawing(html).matchAll(/<polyline [^>]*points="([^"]+)"/g)].map(([, points]) => points!);
    const current = (html: string) => [...html.matchAll(/<a href="([^"]+)" data-from="(\d)" aria-current="true">/g)].map(([, , from]) => from);

    // Dior is nearer to the first entrance.
    const near = await page("/uz/map?store=dior");
    expect(current(near)).toEqual(["1"]);
    const [link] = near.match(/\/uz\/map\?store=dior&(amp;)?from=2/)!;
    const far = await page(link!.replace("&amp;", "&"));
    expect(current(far)).toEqual(["2"]);
    expect(chosen(far).map(([slug]) => slug)).toEqual(["dior"]);
    expect(lines(near)[0]).toMatch(/^490,/);
    expect(lines(far)[0]).toMatch(/^1510,/);
    expect(lines(far)[0]!.split(" ").at(-1)).toBe(lines(near)[0]!.split(" ").at(-1));
    // The other floor and the other language keep it.
    expect(far).toMatch(/map\?floor=2&(amp;)?from=2"/);
    expect(far).toMatch(/id="switch" href="\/ru\/map\?store=dior&(amp;)?from=2"/);
    expect(await page("/ru/map?floor=2&from=2")).toMatch(/data-from="2" aria-current="true">Эскалатор 2/);
  });

  it("an impossible entrance counts as not given", async () => {
    for (const from of ["0", "3", "x", "1&from=2"]) expect(await page(`/uz/map?store=dior&from=${from}`), from).toMatch(/data-from="1" aria-current="true"/);
  });

  it("is hidden until a store is chosen", async () => {
    const html = await page("/uz/map?floor=2");
    expect(html).toContain('<g class="route" aria-hidden="true" hidden>');
    expect(html).toMatch(/class="legend-route"[^>]* hidden/);
  });
});

describe("the visitor shows where they stand", () => {
  const on = createApp();
  on.locals.qrNav = true;
  const plain = async (path: string) => (await request(on).get(path).expect(200)).text.replaceAll("&#x3D;", "=").replaceAll("&amp;", "&");
  const way = (html: string, shape = "wide") => drawing(html, shape).match(/<g class="route"[^>]*>\s*<polyline points="([^"]*)"/)![1]!;
  const dot = (html: string, shape = "wide") => drawing(html, shape).match(/<g class="here" transform="translate\(([^)]+)\)" aria-hidden="true">/)?.[1];
  const pinOf = (html: string, at: string, shape = "wide") => attribute(drawing(html, shape).match(new RegExp(`<a [^>]*data-at="${at}"[^>]*>`))![0], "data-pin");
  const ends = (points: string) => [points.split(" ")[0]!.replace(",", " "), points.split(" ").at(-1)!.replace(",", " ")];

  it("the way begins beside that store or room, in both drawings", async () => {
    for (const at of ["z-1-03", "r-1-toilet-2", "r-1-taxi"]) {
      const html = await plain(`/uz/map?store=chicco&at=${at}`);
      expect(chosen(html).map(([slug]) => slug)).toEqual(["chicco"]);
      for (const shape of ["wide", "phone"]) {
        expect(dot(html, shape), at).toBe(pinOf(html, at, shape));
        expect(ends(way(html, shape)), at).toEqual([pinOf(html, at, shape), pinOf(html, mapZones.chicco![1], shape)]);
      }
      expect(html).toMatch(/legend-route"[^>]*>Sizdan yo&#x27;l</);
    }
    const html = await plain("/ru/map?store=chicco&at=z-1-03");
    expect(html).toContain("<span>Рядом: Mothercare</span>");
    expect(html).toContain('href="/ru/map?floor=2&at=z-1-03"');
    expect(html).toContain('id="switch" href="/uz/map?store=chicco&at=z-1-03"');
  });

  it("works without JavaScript: button, place, goal", async () => {
    const before = await plain("/uz/map?store=chicco");
    const [, button] = before.match(/class="map-here" href="([^"]+)"/)!;
    const picking = await plain(button!);
    expect(picking).toContain("data-picking");
    expect(picking).toMatch(/data-note="pick"><span>/);
    const link = attribute(placesOf(picking).find((tag) => tag.includes('data-store="mothercare"'))!, "href")!;
    expect(link).toBe("/uz/map?store=chicco&at=z-1-03");
    expect(dot(await plain(link))).toBeDefined();
  });

  it("on another floor than the goal: first to the escalators, then on from the same ones", async () => {
    // Nike is upstairs. The visitor looks for themselves on the ground floor, and the goal is not forgotten.
    const picking = await plain("/uz/map?store=nike&pick=1");
    expect(openFloor(picking) ?? "1").toBe("1");
    const link = attribute(placesOf(picking).find((tag) => tag.includes('data-store="gucci"') || tag.includes('data-store="mothercare"'))!, "href")!;
    expect(link).toMatch(/^\/uz\/map\?store=nike&at=z-1-\d\d&first=1$/);

    const first = await plain(link);
    expect(dot(first)).toBeDefined();
    expect(first).toContain("<h2>Nike</h2>");
    const [, hall] = first.match(/data-note="change"[^>]*><span>(\d)-eskalator yoki lift orqali 2-qavatga/)!;
    const second = await plain(first.match(/data-note="change"[\s\S]*?<a href="([^"]+)"/)![1]!);
    expect(chosen(second)).toEqual([["nike", "z-2-02"]]);
    expect(dot(second)).toBeUndefined();
    expect(second).toContain(`<span>Siz hozir: 1-qavat. Avval ${hall}-eskalatorgacha boring.</span>`);
    for (const shape of ["wide", "phone"]) expect(ends(way(first, shape))[1]).toBe(ends(way(second, shape))[0]);
  });

  it("a link with only the visitor's place opens their floor and chooses no goal (a QR code could hold it)", async () => {
    const html = await plain("/uz/map?at=z-2-02");
    expect(html).toMatch(/map\?floor=2&at=z-2-02" aria-current="true"/);
    expect(chosen(html)).toEqual([]);
    expect(dot(html)).toBeDefined();
    expect(html).toContain("<span>Nike yonida</span>");
    // A place without a store has only its number.
    expect(await plain("/uz/map?at=z-1-14")).toMatch(/<span>\d+-joy yonida<\/span>/);
  });

  it("the store of the opening is an example, not a goal", async () => {
    const html = await plain("/uz/map");
    expect(html).toContain(" data-example>");
    expect(html).toContain('class="map-here" href="/uz/map?pick=1"');
    expect(await plain("/uz/map?store=prada")).not.toContain("data-example");
  });

  it("the lists under the map keep the place too", async () => {
    const html = await plain("/uz/map?store=chicco&at=z-1-03");
    expect(html).toContain('<a class="option" href="/uz/map?store=dior&at=z-1-03"');
    expect(html).toMatch(/<li><a href="\/uz\/map\?floor=1&room=bank&at=z-1-03"/);
  });

  it("while the switch is off there is no button, and the address changes nothing", async () => {
    const html = (await page("/uz/map?store=chicco&at=z-1-03&pick=2")).replaceAll("&amp;", "&");
    expect(html).toContain('class="map-here" hidden');
    expect(openFloor(html)).toBe("1");
    expect(dot(html)).toBeUndefined();
    expect(html).not.toMatch(/ data-(at="z-1-03" data-from|picking)/);
    expect(await page("/uz/help")).not.toContain("Men shu yerdaman");
    expect(await plain("/uz/help")).toContain("Men shu yerdaman");
  });

  it("an unknown or impossible place counts as not given", async () => {
    for (const at of ["z-1-99", "z-9-01", "r-1-gym", "entrance-0", "%3Cscript%3E", "z-1-03&at=z-1-04"]) {
      const html = await plain(`/uz/map?store=dior&at=${at}`);
      expect(dot(html), at).toBeUndefined();
      expect(html, at).toMatch(/data-from="1" aria-current="true"/);
    }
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
    for (const part of ['map-floors"', 'class="map"', "template data-details=", 'script src="/vendor/panzoom']) expect(html).toContain(part);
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
