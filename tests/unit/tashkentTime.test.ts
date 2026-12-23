import { describe, expect, it } from "vitest";
import { addDays, startOfDay, tashkentDay } from "../../src/lib/tashkentTime.js";

describe("Tashkent days", () => {
  it("start at 19:00 UTC of the day before", () => {
    expect(startOfDay("2026-12-28").toISOString()).toBe("2026-12-27T19:00:00.000Z");
  });

  it("change at midnight in Tashkent, not in UTC", () => {
    expect(tashkentDay(new Date("2026-12-27T18:59:59.999Z"))).toBe("2026-12-27");
    expect(tashkentDay(new Date("2026-12-27T19:00:00.000Z"))).toBe("2026-12-28");
  });

  it("can be added across a month, a year and a leap day", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it.each(["2026-02-30", "2026-13-01", "27.12.2026", ""])("reject %s", (day) => {
    expect(() => startOfDay(day)).toThrow("Invalid date");
  });
});
