/** ZIP code distance: direction, bulk list parsing, rows, export, map scene. */
import { describe, expect, it } from "vitest";
import {
  BULK_MESSAGES,
  distanceRows,
  parseDistanceLines,
  zipsOfLines,
} from "@/lib/search/distance-bulk";
import { bearingDegrees, compassPoint } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  DISTANCE_EXPORT_HEADER,
  distanceExportRows,
  distanceExportTable,
} from "@/lib/exports/distance-export";
import { cellsToCsv } from "@/lib/exports/export-text";
import { distanceScene, FROM_PAINT, TO_PAINT } from "@/lib/map/distance-scene";
import { distanceExample } from "@/lib/data/build-examples";
import { ZIP_MESSAGES } from "@/lib/us/zip-input";

const rec = (
  zip: string,
  lat: number,
  lng: number,
  type: "area" | "po" = "area",
): ZipRecord => ({
  zip,
  type,
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat,
  lng,
  landSqMi: 1,
  pop: 100,
});
const HOUSTON = rec("77002", 29.7569, -95.3657);
const PEARLAND = rec("77584", 29.5426, -95.3227);
const NYC = rec("10001", 40.7506, -73.9971);
const BOSTON = rec("02108", 42.3576, -71.0638);
const found = new Map([HOUSTON, PEARLAND, NYC, BOSTON].map((z) => [z.zip, z]));

describe("direction", () => {
  it("names the 4 main points", () => {
    const o = { lat: 30, lng: -95 };
    expect(compassPoint(bearingDegrees(o, { lat: 31, lng: -95 }))).toBe(
      "north",
    );
    expect(compassPoint(bearingDegrees(o, { lat: 30, lng: -94 }))).toBe("east");
    expect(compassPoint(bearingDegrees(o, { lat: 29, lng: -95 }))).toBe(
      "south",
    );
    expect(compassPoint(bearingDegrees(o, { lat: 30, lng: -96 }))).toBe("west");
  });
  it("77002 → 10001 is northeast, 77002 → 77584 is south", () => {
    expect(compassPoint(bearingDegrees(HOUSTON, NYC))).toBe("northeast");
    expect(compassPoint(bearingDegrees(HOUSTON, PEARLAND))).toBe("south");
  });
  it("wraps any angle", () => {
    expect(compassPoint(359)).toBe("north");
    expect(compassPoint(-45)).toBe("northwest");
    expect(compassPoint(720 + 90)).toBe("east");
  });
});

describe("parseDistanceLines", () => {
  it("reads comma, space, tab and semicolon pairs; ZIP+4 is cut", () => {
    const r = parseDistanceLines(
      "77002, 10001\n77002 77584\n77002\t02108\n77002;10001-1234",
      null,
    );
    expect(r.lines.map((l) => [l.from, l.to, l.error])).toEqual([
      ["77002", "10001", null],
      ["77002", "77584", null],
      ["77002", "02108", null],
      ["77002", "10001", null],
    ]);
    expect(r.truncated).toBe(false);
  });
  it("keeps line numbers and skips blank lines", () => {
    const r = parseDistanceLines("\n77002 10001\n\n   \n77584 02108\n", null);
    expect(r.lines.map((l) => l.line)).toEqual([2, 5]);
  });
  it("gives each bad line its own message", () => {
    const r = parseDistanceLines(
      "7700 10001\n770021 10001\nabc 10001\n77002 10001 77584",
      null,
    );
    expect(r.lines.map((l) => l.error)).toEqual([
      ZIP_MESSAGES.fourDigits("7700"),
      ZIP_MESSAGES.tooLong,
      BULK_MESSAGES.notZip("abc"),
      BULK_MESSAGES.pair,
    ]);
  });
  it("single ZIPs use the From ZIP, or ask for one", () => {
    expect(parseDistanceLines("77584", "77002").lines[0]).toMatchObject({
      from: "77002",
      to: "77584",
      error: null,
    });
    expect(parseDistanceLines("77584", null).lines[0].error).toBe(
      BULK_MESSAGES.needFrom,
    );
  });
  it("uses at most the limit and says so", () => {
    const text = Array.from({ length: 1001 }, () => "77002 10001").join("\n");
    const r = parseDistanceLines(text, null);
    expect(r.lines).toHaveLength(1000);
    expect(r.truncated).toBe(true);
    expect(
      parseDistanceLines(text.split("\n").slice(0, 1000).join("\n"), null)
        .truncated,
    ).toBe(false);
  });
  it("lists each needed ZIP once, skipping bad lines", () => {
    const r = parseDistanceLines("77002 10001\n77002 02108\nabc 1", null);
    expect(zipsOfLines(r.lines)).toEqual(["77002", "10001", "02108"]);
  });
});

describe("distanceRows", () => {
  it("measures found pairs and turns missing ZIPs into a line error", () => {
    const rows = distanceRows(
      parseDistanceLines("77002 10001\n77002 99999", null).lines,
      found,
    );
    expect(rows[0].miles).toBeGreaterThan(1400);
    expect(rows[0].miles).toBeLessThan(1430);
    expect(rows[0].direction).toBe("northeast");
    expect(rows[1]).toMatchObject({
      miles: null,
      error: ZIP_MESSAGES.notFound("99999"),
    });
  });
});

describe("distance export", () => {
  const rows = distanceRows(
    parseDistanceLines("77002 02108\nabc\n77002 77584", null).lines,
    found,
  );
  it("has only lines with a distance; leading zeros stay text", () => {
    const body = distanceExportRows(rows);
    expect(body).toHaveLength(2);
    expect(body[0][1]).toBe("02108");
    const t = distanceExportTable(rows, new Date(2026, 11, 5));
    expect(t.textColumns).toEqual([0, 1]);
    expect(t.header).toEqual(DISTANCE_EXPORT_HEADER);
    expect(t.notes.join(" ")).toContain("1 line(s) with a problem");
    expect(t.notes[0]).toContain("2026-12-05");
    expect(cellsToCsv(t.header, t.rows).split("\r\n")[1]).toContain("02108");
  });
});

describe("distanceScene", () => {
  it("one pair: two ends, two pins, a labelled line, fit around both", () => {
    const s = distanceScene(
      [
        {
          from: { point: HOUSTON, record: HOUSTON },
          to: { point: PEARLAND, record: PEARLAND },
          label: "14.7 mi",
        },
      ],
      null,
      "k",
    );
    expect(s.area.map((z) => [z.zip.zip, z.paint])).toEqual([
      ["77002", FROM_PAINT],
      ["77584", TO_PAINT],
    ]);
    expect(s.pins).toHaveLength(2);
    expect(s.lines).toEqual([
      {
        from: HOUSTON,
        to: PEARLAND,
        label: "14.7 mi",
        n: undefined,
        zip: "77584",
      },
    ]);
    const [w, so, e, n] = s.home;
    expect(w).toBeLessThan(HOUSTON.lng);
    expect(e).toBeGreaterThan(PEARLAND.lng);
    expect(so).toBeLessThan(PEARLAND.lat);
    expect(n).toBeGreaterThan(HOUSTON.lat);
    expect(s.homeKey).toBe("k");
  });
  it("bulk: points only, one pin per start, numbered lines, ZIP labels", () => {
    const pair = (a: ZipRecord, b: ZipRecord, n: number) => ({
      from: { point: a, record: a },
      to: { point: b, record: b },
      label: null,
      n,
    });
    const s = distanceScene(
      [pair(HOUSTON, NYC, 1), pair(HOUSTON, BOSTON, 3)],
      null,
      "b",
    );
    expect(s.pointsOnly).toBe(true);
    expect(s.pins).toHaveLength(1);
    expect(s.lines.map((l) => l.n)).toEqual([1, 3]);
    expect(s.labels).toBe(true);
  });
  it("no pairs: no auto-fit", () => {
    expect(distanceScene([], null, "x").homeKey).toBe("");
  });
});

describe("distanceExample (build time, real data)", () => {
  it("nearest ZIPs with people from 77002, nearest first", () => {
    const ex = distanceExample("77002", 12)!;
    expect(ex.from.zip).toBe("77002");
    expect(ex.rows).toHaveLength(12);
    const miles = ex.rows.map((r) => r.miles);
    expect([...miles].sort((a, b) => a - b)).toEqual(miles);
    expect(
      ex.rows.every((r) => r.to.type === "area" && (r.to.pop ?? 0) > 0),
    ).toBe(true);
  });
  it("unknown ZIP → null", () => {
    expect(distanceExample("00000", 5)).toBeNull();
  });
});
