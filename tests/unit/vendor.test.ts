import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Browsers get the copy in public/vendor. After "npm update gsap" it has to be copied again.
it("the GSAP file on the site is the installed version", () => {
  const { version } = JSON.parse(readFileSync("node_modules/gsap/package.json", "utf8"));
  const name = `gsap-${version}.min.js`;
  expect(readdirSync("public/vendor")).toEqual([name]);
  expect(readFileSync(`public/vendor/${name}`, "utf8")).toBe(readFileSync("node_modules/gsap/dist/gsap.min.js", "utf8"));
  expect(readFileSync("views/partials/motion.hbs", "utf8")).toContain(`/vendor/${name}`);
});
