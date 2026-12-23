import { describe, expect, it } from "vitest";
import { searchFields } from "../../src/services/searchFields.js";

describe("searchFields", () => {
  it("joins names and keywords without repeats", () => {
    const fields = searchFields({ name: { uz: "Nur", ru: "Нур" }, keywords: ["Pomada", "nur", "Ro‘mol"] });
    expect(fields).toEqual({ searchText: "nur|нур|pomada|ro'mol", searchKey: "nur|pomada|romol" });
  });
});
