/** Bulk share links, numbered line markers (both maps' data) and the county ZIP list export. */
import { describe, expect, it } from "vitest";
import { bulkHash, readBulkHash } from "@/lib/search/bulk-link";
import {
  groupLabel,
  groupMarkers,
  groupingScale,
  markerLabel,
  markerWidth,
} from "@/lib/map/line-markers";
import { distanceScene } from "@/lib/map/distance-scene";
import { LINE_MARKER_H } from "@/lib/map/map-style";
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
  const m = (n: number, x: number, y = 0) => ({ n, zip: `7700${n}`, x, y });
  it("label = line number + ZIP; group label = range", () => {
    expect(markerLabel(3, "77005")).toBe("3 · 77005");
    expect(groupLabel([1, 2, 3, 4])).toBe("1–4");
    expect(groupLabel([4, 1])).toBe("1, 4");
    expect(groupLabel([1, 3, 9])).toBe("1, 3, 9");
    expect(groupLabel([1, 2, 5, 9])).toBe("1–9 (4)");
    expect(markerWidth("1000 · 77005")).toBeGreaterThan(markerWidth("1"));
  });
  it("overlapping markers join one group, lower line numbers first", () => {
    const g = groupMarkers([m(2, 0), m(1, 5), m(3, 400)], 1);
    expect(g.map((x) => [x.ns, x.label])).toEqual([
      [[1, 2], "1–2"],
      [[3], "3 · 77003"],
    ]);
    expect(g[0].x).toBe(5); // the group stays where line 1 is
  });
  it("zoomed in (smaller scale) the group splits", () => {
    const two = [m(1, 0), m(2, 20)];
    expect(groupMarkers(two, 1)).toHaveLength(1);
    expect(groupMarkers(two, 0.1)).toHaveLength(2);
  });
  it("picture mode: every line its own label, stacked below, none overlap", () => {
    const g = groupMarkers([m(1, 0), m(2, 1), m(3, 2)], 1, true);
    expect(g.map((x) => x.label)).toEqual([
      "1 · 77001",
      "2 · 77002",
      "3 · 77003",
    ]);
    expect(g[1].y - g[0].y).toBeGreaterThanOrEqual(LINE_MARKER_H);
    expect(g[2].y - g[1].y).toBeGreaterThanOrEqual(LINE_MARKER_H);
  });
  it("picture mode: more than 8 on one spot still group (no endless column)", () => {
    const many = Array.from({ length: 20 }, (_, i) => m(i + 1, 0));
    const g = groupMarkers(many, 1, true);
    expect(g.length).toBeLessThan(20);
    expect(g.flatMap((x) => x.ns)).toHaveLength(20);
  });
  it("no two final labels overlap, even after a group label grew", () => {
    const pts = Array.from({ length: 400 }, (_, i) => ({
      n: i * 3 + 1, // gaps → wide "a–b (n)" labels
      zip: "77005",
      x: (i * 37) % 900,
      y: (i * 53) % 300,
    }));
    const g = groupMarkers(pts, 1);
    for (let i = 0; i < g.length; i++)
      for (let j = i + 1; j < g.length; j++) {
        const a = g[i];
        const b = g[j];
        const apart =
          Math.abs(a.x - b.x) >=
            (markerWidth(a.label) + markerWidth(b.label)) / 2 ||
          Math.abs(a.y - b.y) >= LINE_MARKER_H;
        expect(apart, `${a.label} / ${b.label}`).toBe(true);
      }
    expect(g.flatMap((x) => x.ns)).toHaveLength(400);
  });
  it("1,000 markers on one spot: one group 1–1000, quickly", () => {
    const many = Array.from({ length: 1000 }, (_, i) => m(i + 1, i % 10));
    const t0 = performance.now();
    const g = groupMarkers(many, 1);
    expect(g.map((x) => x.label)).toEqual(["1–1000"]);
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
      ["1 · 77005", [b.lng, b.lat]],
      ["4 · 77030", [c.lng, c.lat]],
    ]);
    expect(data.lines.features.map((f) => f.properties?.n)).toEqual([1, 4]);
    expect(data.centers.features.map((f) => f.properties?.label)).toEqual([
      "77002",
    ]);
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

describe("marker grouping scale", () => {
  it("rounds up to steps of 2^¼ (never smaller than the real scale)", () => {
    for (const s of [0.013, 0.5, 1, 3.7, 120]) {
      const g = groupingScale(s);
      expect(g).toBeGreaterThanOrEqual(s);
      expect(g / s).toBeLessThan(2 ** 0.25 + 1e-9);
    }
    expect(groupingScale(1)).toBe(1);
  });
});
