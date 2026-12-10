import { describe, expect, it } from "vitest";
import {
  ZIP_MESSAGES,
  closestZipNumber,
  normalizeName,
  parseQuery,
  parseZipList,
} from "@/lib/us/zip-input";

describe("parseQuery (UX-RULES §1)", () => {
  it("accepts 5 digits, trims spaces, cuts ZIP+4", () => {
    expect(parseQuery("77005")).toEqual({ kind: "zip", zip: "77005" });
    expect(parseQuery(" 77005 ")).toEqual({ kind: "zip", zip: "77005" });
    expect(parseQuery("77005-1234")).toEqual({ kind: "zip", zip: "77005" });
    expect(parseQuery("02108")).toEqual({ kind: "zip", zip: "02108" });
  });
  it("4 digits → Did you mean 0…?", () => {
    expect(parseQuery("2108")).toEqual({
      kind: "error",
      message: ZIP_MESSAGES.fourDigits("2108"),
    });
    expect(ZIP_MESSAGES.fourDigits("2108")).toBe(
      "ZIP codes have 5 digits. Did you mean 02108?",
    );
  });
  it("6+ digits → extra number", () => {
    expect(parseQuery("770051")).toEqual({
      kind: "error",
      message: ZIP_MESSAGES.tooLong,
    });
  });
  it("empty → empty", () => {
    expect(parseQuery("   ")).toEqual({ kind: "empty" });
  });
  it("City, ST and plain city", () => {
    expect(parseQuery("Houston, TX")).toEqual({
      kind: "city",
      city: "Houston",
      state: "TX",
    });
    expect(parseQuery("  San   Antonio , texas ")).toEqual({
      kind: "city",
      city: "San Antonio",
      state: "texas",
    });
    expect(parseQuery("Houston")).toEqual({
      kind: "city",
      city: "Houston",
      state: null,
    });
  });
  it("lat, lng point", () => {
    expect(parseQuery("29.756, -95.365")).toEqual({
      kind: "point",
      lat: 29.756,
      lng: -95.365,
    });
  });
  it("text without letters is not a city", () => {
    expect(parseQuery("!!!")).toEqual({
      kind: "error",
      message: ZIP_MESSAGES.textNotFound,
    });
  });
  it("HTML stays plain text (escaping is done by React)", () => {
    const q = parseQuery("<script>alert(1)</script>");
    expect(q.kind).toBe("city");
  });
});

describe("parseZipList", () => {
  it("any separator, ZIP+4, duplicates removed, bad pieces listed", () => {
    const r = parseZipList(
      "77005, 77401;77584\n02134\t77005 77005-1234 abc 1234",
    );
    expect(r.zips).toEqual(["77005", "77401", "77584", "02134"]);
    expect(r.invalid).toEqual(["abc", "1234"]);
    expect(r.truncated).toBe(false);
    expect(r.duplicates).toBe(2);
  });
  it("stops at the limit and says so", () => {
    const r = parseZipList("10001 10002 10003", 2);
    expect(r.zips).toEqual(["10001", "10002"]);
    expect(r.truncated).toBe(true);
  });
});

describe("helpers", () => {
  it("normalizeName ignores case, accents, dots", () => {
    expect(normalizeName("St. Louis")).toBe(normalizeName("st louis"));
    expect(normalizeName("Cañon City")).toBe("canon city");
  });
  it("closestZipNumber", () => {
    expect(closestZipNumber("77010", ["77002", "77011", "77030"])).toBe(
      "77011",
    );
    expect(closestZipNumber("77010", [])).toBeNull();
  });
});
