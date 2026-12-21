import { describe, expect, it } from "vitest";
import { searchFields } from "../../src/services/searchFields.js";

describe("searchFields", () => {
  it("joins names and keywords in lower case without repeats", () => {
    const fields = searchFields({ name: { uz: "Nur", ru: "Нур" }, keywords: ["Pomada", "nur"] });
    expect(fields.searchText).toBe("nur|нур|pomada|nur");
  });
});
