import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Browsers get the copies in public/vendor. After "npm update" of one of these it has to be copied again.
const copies = [
  { package: "gsap", file: "gsap.min.js", name: (version: string) => `gsap-${version}.min.js` },
  { package: "@panzoom/panzoom", file: "panzoom.min.js", name: (version: string) => `panzoom-${version}.min.js` },
].map((copy) => {
  const { version } = JSON.parse(readFileSync(`node_modules/${copy.package}/package.json`, "utf8"));
  return { ...copy, name: copy.name(version) };
});

it.each(copies)("the $package file on the site is the installed version", ({ package: from, file, name }) => {
  expect(readFileSync(`public/vendor/${name}`, "utf8")).toBe(readFileSync(`node_modules/${from}/dist/${file}`, "utf8"));
});

// Two files that need each other, so they have a folder of their own.
const qr = `qr-${JSON.parse(readFileSync("node_modules/qr/package.json", "utf8")).version}`;

it.each(["index.js", "decode.js"])("the qr file %s on the site is the installed version", (file) => {
  expect(readFileSync(`public/vendor/${qr}/${file}`, "utf8")).toBe(readFileSync(`node_modules/qr/${file}`, "utf8"));
});

it("has no old copies, and the pages load the current ones", () => {
  expect(readdirSync("public/vendor").sort()).toEqual([...copies.map((copy) => copy.name), qr].sort());
  expect(readFileSync("public/js/cashier.js", "utf8")).toContain(`/vendor/${qr}/decode.js`);
  expect(readFileSync("views/partials/motion.hbs", "utf8")).toContain(`/vendor/${copies[0]!.name}`);
  expect(readFileSync("views/map.hbs", "utf8")).toContain(`/vendor/${copies[1]!.name}`);
});

it("the scanner loads the version that is on the site", () => {
  expect(readFileSync("public/js/scan.js", "utf8")).toContain(`../vendor/${qr}/decode.js`);
});
