import decodeQR from "qr/decode.js";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-lib.js";
import { createApp } from "../../src/app.js";
import { connectDb } from "../../src/db.js";
import { navPoints } from "../../src/lib/navPoints.js";
import { loggedIn, ORIGIN, prepareAdmin } from "../helpers/admin.js";
import { startTestDb } from "../helpers/db.js";

const app = createApp();
app.locals.qrNav = true;
let stop: () => Promise<void>;
let admin: Awaited<ReturnType<typeof loggedIn>>;

beforeAll(async () => {
  stop = await startTestDb();
  await connectDb();
  await seedDemo();
  await prepareAdmin();
  admin = await loggedIn(app);
});
afterAll(() => stop());

// Reads the drawings of a page as a camera would.
function codes(html: string) {
  return [...html.matchAll(/<svg viewBox="0 0 (\d+) \d+"[^>]*><path d="([^"]+)"/g)].map(([, text, path]) => {
    const [size, zoom] = [Number(text), 4];
    const data = new Uint8Array((size * zoom) ** 2 * 4).fill(255);
    for (const [, x, y] of path!.matchAll(/M(\d+) (\d+)h1/g)) {
      for (let i = 0; i < zoom * zoom; i++) data.fill(0, ((Number(y) * zoom + Math.floor(i / zoom)) * size * zoom + Number(x) * zoom + (i % zoom)) * 4, ((Number(y) * zoom + Math.floor(i / zoom)) * size * zoom + Number(x) * zoom + (i % zoom)) * 4 + 3);
    }
    return decodeQR({ width: size * zoom, height: size * zoom, data });
  });
}

it("is closed without a login", async () => {
  for (const path of ["/admin/qr", "/admin/qr/print"]) {
    const answer = await request(app).get(path);
    expect([answer.status, answer.headers.location]).toEqual([302, "/admin/login"]);
  }
});

it("shows every point once: its number, names, place and a code that reads as its address", async () => {
  const html = (await admin.get("/admin/qr").expect(200)).text;
  expect(codes(html)).toEqual(navPoints.map(({ id }) => `${ORIGIN}/q/${id}`));
  for (const { id, spot } of navPoints) expect(html).toContain(`ID ${id}, koordinata ${spot.wide.x}, ${spot.wide.y}`);
  expect(html).toContain("1-kirish");
  expect(html).toContain("1-й вход");
  expect(html).toContain('href="/admin/qr" aria-current="page"');
  // The rules of the panel allow no styles inside the page.
  expect(html).not.toContain("style=");
});

it("prints all the signs or one, and nothing for an unknown point", async () => {
  expect(codes((await admin.get("/admin/qr/print").expect(200)).text)).toHaveLength(navPoints.length);
  const one = (await admin.get("/admin/qr/print?id=2-03").expect(200)).text;
  expect(codes(one)).toEqual([`${ORIGIN}/q/2-03`]);
  expect(one).toContain("<title>qr-2-03</title>");
  expect(one).toMatch(/2-qavat.*2/s);
  for (const id of ["9-99", "", "%3Cscript%3E", "1-01&id=1-02", "constructor"]) await admin.get(`/admin/qr/print?id=${id}`).expect(404);
});

it("says what is missing when the site does not know its address", async () => {
  delete process.env.PUBLIC_BASE_URL;
  const html = (await admin.get("/admin/qr").expect(200)).text;
  await admin.get("/admin/qr/print").expect(404);
  process.env.PUBLIC_BASE_URL = ORIGIN;
  expect(html).toContain("PUBLIC_BASE_URL");
  expect(codes(html)).toEqual([]);
});

it("is not there while the feature is off", async () => {
  app.locals.qrNav = false;
  await admin.get("/admin/qr").expect(404);
  await admin.get("/admin/qr/print").expect(404);
  expect((await admin.get("/admin")).text).not.toContain("/admin/qr");
  app.locals.qrNav = true;
});
