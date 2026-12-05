/** Detailed ZIP3 shape files: which files a view needs, and their size per view. */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { publicDataFile, readJsonFile } from "@/lib/data/country-files";
import { detailPrefixesInView, type DetailEntry } from "@/lib/data/loaders";
import type { LngLatBox as Bbox } from "@/lib/search/geo";
import { topologyToShapes } from "@/lib/data/topojson";
import { makeProjection, svgMapView } from "@/lib/map/map-view";
import { DETAIL_MAX_KB } from "@/lib/site";

// The pipeline writes exactly 5 numbers per prefix.
const index = readJsonFile<{ prefixes: Record<string, DetailEntry> }>(
  publicDataFile("shapes-detail", "index.json"),
).prefixes;
const gzipKb = (prefix: string) =>
  gzipSync(readFileSync(publicDataFile("shapes-detail", `${prefix}.json`)))
    .length / 1024;

// Map views about as large as the street map shows at the detail zoom (10) on a wide screen.
const VIEWS: Record<string, Bbox> = {
  boston: [-71.6, 42.1, -70.6, 42.6],
  houston: [-95.9, 29.5, -94.9, 30.0],
  nyc: [-74.5, 40.5, -73.5, 41.0],
  losAngeles: [-118.8, 33.8, -117.8, 34.3],
  chicago: [-88.2, 41.6, -87.2, 42.1],
};

describe("detail shape files per view", () => {
  it("Boston harbor view needs 021", () => {
    expect(detailPrefixesInView(index, VIEWS.boston, DETAIL_MAX_KB)).toContain(
      "021",
    );
  });
  it("a whole-country view is too big for detail (null)", () => {
    expect(
      detailPrefixesInView(index, [-125, 24, -66, 50], DETAIL_MAX_KB),
    ).toBeNull();
  });
  it.each(Object.entries(VIEWS))(
    "%s: files in view < 300 KB gzip (measured)",
    (_, view) => {
      const prefixes = detailPrefixesInView(index, view, DETAIL_MAX_KB);
      expect(prefixes).not.toBeNull();
      const kb = prefixes!.reduce((sum, p) => sum + gzipKb(p), 0);
      expect(kb).toBeLessThan(300);
    },
  );
  it("index sizes match the real gzip sizes (±10%)", () => {
    for (const p of ["021", "770", "100", "900"]) {
      expect(Math.abs(index[p][4] - gzipKb(p))).toBeLessThan(
        index[p][4] * 0.1 + 0.5,
      );
    }
  });
  it("a detail file decodes to ZIP shapes with that prefix", () => {
    const raw = JSON.parse(
      readFileSync(publicDataFile("shapes-detail", "021.json"), "utf8"),
    );
    const shapes = topologyToShapes(raw);
    expect(shapes.size).toBeGreaterThan(30);
    expect([...shapes.keys()].every((z) => z.startsWith("021"))).toBe(true);
  });
});

describe("svgMapView (SVG map → web-map zoom)", () => {
  const proj = makeProjection({ lat: 29.75, lng: -95.36 });
  it("a 1° wide view on 360 px is zoom log2(360·360/512)", () => {
    const [x0, y0] = proj.project([-95.86, 30.0]);
    const [x1, y1] = proj.project([-94.86, 29.5]);
    const v = svgMapView([x0, y0, x1 - x0, y1 - y0], 360, proj);
    expect(v.zoom).toBeCloseTo(Math.log2((360 * 360) / 512), 5);
    expect(v.bbox.map((n) => Number(n.toFixed(4)))).toEqual([
      -95.86, 29.5, -94.86, 30,
    ]);
  });
  it("zooming in 2× adds 1 zoom level", () => {
    const a = svgMapView([0, 0, 1000, 600], 700, proj).zoom;
    const b = svgMapView([250, 150, 500, 300], 700, proj).zoom;
    expect(b - a).toBeCloseTo(1, 5);
  });
});
