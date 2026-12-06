/** Bulk share links, numbered line markers (both maps' data) and the county ZIP list export. */
import { describe, expect, it } from "vitest";
import { bulkHash, readBulkHash } from "@/lib/search/bulk-link";
import { markerWidth, spacedMarkers } from "@/lib/map/line-markers";
import { distanceScene } from "@/lib/map/distance-scene";
import { streetMapData } from "@/lib/map/street-map-data";
import { NO_ZIP_SET } from "@/lib/map/map-scene";
import { countyZipsExportTable } from "@/lib/exports/county-export";
import type { ZipRecord } from "@/lib/search/inclusion";
import { SHARE_LIST_MAX_CHARS } from "@/lib/site";

const rec = (zip: string, lat: number, lng: number): ZipRecord => ({
  zip,
  type: "area",
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat,
  lng,
  landSqMi: 1,
  pop: 100,
});

describe("bulk share link", () => {
  it("round-trips a list and a From ZIP", () => {
    const hash = bulkHash("77002, 77005\n10001 02108", "77030")!;
    expect(hash.startsWith("#bulk&")).toBe(true);
    expect(readBulkHash(hash)).toEqual({
      list: "77002, 77005\n10001 02108",
      from: "77030",
    });
  });
  it("empty list: plain #bulk (the example)", () => {
    expect(bulkHash("  ")).toBe("#bulk");
    expect(readBulkHash("#bulk")).toEqual({ list: null, from: null });
  });
  it("too long for a link: null", () => {
    expect(bulkHash("7".repeat(SHARE_LIST_MAX_CHARS + 1))).toBeNull();
  });
  it("other hashes are not bulk links", () => {
    expect(readBulkHash("#zip=77002")).toBeNull();
    expect(readBulkHash("#bulkx")).toBeNull();
    expect(readBulkHash("")).toBeNull();
  });
  it("cuts a hand-made long list", () => {
    const hash = `#bulk&list=${"1".repeat(SHARE_LIST_MAX_CHARS * 2)}`;
    expect(readBulkHash(hash)?.list).toHaveLength(SHARE_LIST_MAX_CHARS);
  });
});

describe("numbered line markers", () => {
  it("width grows with the digits, never narrower than tall", () => {
    expect(markerWidth(1)).toBe(markerWidth(9));
    expect(markerWidth(1000)).toBeGreaterThan(markerWidth(10));
  });
  it("hides overlapping numbers, lower line numbers win", () => {
    const shown = spacedMarkers(
      [
        { n: 2, x: 0, y: 0 },
        { n: 1, x: 5, y: 0 },
        { n: 3, x: 200, y: 0 },
      ],
      1,
    );
    expect(shown.map((m) => m.n)).toEqual([1, 3]);
  });
  it("zoomed in (smaller scale): both fit", () => {
    const two = [
      { n: 1, x: 0, y: 0 },
      { n: 2, x: 5, y: 0 },
    ];
    expect(spacedMarkers(two, 1)).toHaveLength(1);
    expect(spacedMarkers(two, 0.1)).toHaveLength(2);
  });
  it("1,000 markers on one spot: one number shows, quickly", () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({
      n: i + 1,
      x: (i % 10) * 0.01,
      y: 0,
    }));
    const t0 = performance.now();
    expect(spacedMarkers(many, 1).map((m) => m.n)).toEqual([1]);
    expect(performance.now() - t0).toBeLessThan(200);
  });
  it("street map data: one marker per numbered line at its To end", () => {
    const a = rec("77002", 29.75, -95.36);
    const b = rec("77005", 29.72, -95.42);
    const c = rec("77030", 29.7, -95.4);
    const pair = (from: ZipRecord, to: ZipRecord, n: number) => ({
      from: { point: from, record: from },
      to: { point: to, record: to },
      label: null,
      n,
    });
    const scene = distanceScene([pair(a, b, 1), pair(a, c, 4)], null, "k");
    const data = streetMapData(scene, null, NO_ZIP_SET);
    expect(
      data.lineMarkers.features.map((f) => [
        f.properties?.label,
        f.geometry.coordinates,
      ]),
    ).toEqual([
      ["1", [b.lng, b.lat]],
      ["4", [c.lng, c.lat]],
    ]);
    expect(data.lines.features.map((f) => f.properties?.n)).toEqual([1, 4]);
  });
});

describe("county ZIP list export", () => {
  it("one row per ZIP, ZIP and FIPS as text, main-county rule in the notes", () => {
    const t = countyZipsExportTable(
      { name: "Harris County", fips: "48201" },
      [rec("77002", 29.75, -95.36), rec("77005", 29.72, -95.42)],
      new Date(2026, 11, 6),
    );
    expect(t.rows).toEqual([
      ["77002", "Area", "Houston", "TX", "Harris County", "48201"],
      ["77005", "Area", "Houston", "TX", "Harris County", "48201"],
    ]);
    expect(t.textColumns).toEqual([0, 5]);
    expect(t.notes.join(" ")).toMatch(/largest share of the ZIP's addresses/);
  });
});
