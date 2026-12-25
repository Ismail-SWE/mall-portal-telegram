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

it("has no old copies, and the pages load the current ones", () => {
  expect(readdirSync("public/vendor").sort()).toEqual(copies.map((copy) => copy.name).sort());
  expect(readFileSync("views/partials/motion.hbs", "utf8")).toContain(`/vendor/${copies[0]!.name}`);
  expect(readFileSync("views/map.hbs", "utf8")).toContain(`/vendor/${copies[1]!.name}`);
});
