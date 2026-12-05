/** ZIP code map logic: colors, link hash, search matching, facts, scene, exports. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  colorCounties,
  groupOf,
  makeColorScale,
  paintForZip,
  quantileBreaks,
  quantileLegend,
} from "@/lib/map/choropleth";
import { PAINTS, paintOf } from "@/lib/map/map-paint";
import { boxOfZips, focusBox, type MapScene } from "@/lib/map/map-scene";
import { decodeMapHash, encodeMapHash } from "@/lib/search/map-url";
import { countyQuery, matchInState } from "@/lib/search/map-search";
import {
  density,
  groupTotals,
  regionAt,
  sortZips,
  zipsInBox,
} from "@/lib/search/zip-facts";
import {
  MAP_EXPORT_HEADER,
  mapExportCells,
  mapExportFileName,
} from "@/lib/exports/map-export";
import { cellsToCsv } from "@/lib/exports/export-text";
import { decodeCountySplits } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import type { Polygon } from "@/lib/search/geo";

const rec = (zip: string, over: Partial<ZipRecord> = {}): ZipRecord => ({
  zip,
  type: "area",
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat: 29.75,
  lng: -95.36,
  landSqMi: 2,
  pop: 1000,
  ...over,
});
const square = (x: number, y: number, s = 1): Polygon[] => [
  [
    [
      [x, y],
      [x + s, y],
      [x + s, y + s],
      [x, y + s],
      [x, y],
    ],
  ],
];

describe("quantile colors", () => {
  it("five groups with about the same number of values", () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    const breaks = quantileBreaks(values);
    expect(breaks).toHaveLength(4);
    const counts = [0, 0, 0, 0, 0];
    for (const v of values) counts[groupOf(v, breaks)]++;
    for (const c of counts) expect(c).toBeGreaterThanOrEqual(19);
  });
  it("many equal values give fewer groups, never empty ones", () => {
    const breaks = quantileBreaks([0, 0, 0, 0, 0, 0, 0, 5, 9, 12]);
    expect(new Set(breaks).size).toBe(breaks.length);
    expect(breaks[0]).toBe(0);
  });
  it("legend: up to / ranges / over, lightest and darkest shade used", () => {
    const rows = quantileLegend([10, 20, 30, 40], String, 1);
    expect(rows.map((r) => r.label)).toEqual([
      "Up to 10",
      "11 – 20",
      "21 – 30",
      "31 – 40",
      "Over 40",
    ]);
    expect(rows[0].paint).toBe("qnt0");
    expect(rows[4].paint).toBe("qnt4");
    const two = quantileLegend([0], String, 1);
    expect(two.map((r) => r.paint)).toEqual(["qnt0", "qnt4"]);
  });
  it("ZIP without a value → no data; ZIP paint matches its legend row", () => {
    const zips = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) =>
      rec(String(n).padStart(5, "0"), { pop: n * 100 }),
    );
    const scale = makeColorScale("population", zips, null);
    expect(paintForZip(rec("99999", { pop: null }), scale)).toBe("nodata");
    expect(paintForZip(zips[0], scale)).toBe("qnt0");
    expect(paintForZip(zips[9], scale)).toBe("qnt4");
    expect(paintForZip(zips[0], makeColorScale("plain", zips, null))).toBe(
      "plain",
    );
  });
});

describe("county colors", () => {
  it("touching counties never share a color", () => {
    // Four counties in a row: A-B, B-C, C-D touch.
    const zips = ["a", "b", "c", "d"].map((c, i) =>
      rec(`0000${i}`, { countyFips: c }),
    );
    const neighbors = new Map([
      ["00000", ["00001"]],
      ["00001", ["00000", "00002"]],
      ["00002", ["00001", "00003"]],
      ["00003", ["00002"]],
    ]);
    const colors = colorCounties(zips, neighbors);
    expect(colors.get("a")).not.toBe(colors.get("b"));
    expect(colors.get("b")).not.toBe(colors.get("c"));
    expect(colors.get("c")).not.toBe(colors.get("d"));
    // Balanced: four counties use four different colors.
    expect(new Set(colors.values()).size).toBe(4);
  });
});

describe("paint table matches the CSS classes", () => {
  const css = ["styles/zip-map.css", "styles/radius-tool.css"]
    .map((f) => readFileSync(join(process.cwd(), f), "utf8"))
    .join("\n");
  it.each(Object.keys(PAINTS))("%s", (token) => {
    const block = css.match(new RegExp(`\\.${token} \\{([^}]*)\\}`))?.[1];
    expect(block, `no .${token} rule`).toBeTruthy();
    const p = paintOf(token);
    expect(block).toContain(`--hit: var(${p.color})`);
    const mix = block!.match(/--mix: (\d+)%/)?.[1];
    // k0–k9 use the default 32% from .zp.on.
    expect(Number(mix ?? 32)).toBe(Math.round(p.mix * 100));
    expect(block!.includes("--edge: var(--map-zip-line)")).toBe(
      p.edge === "line",
    );
  });
});

describe("link hash", () => {
  it("reads #zip= and #q=", () => {
    expect(decodeMapHash("#zip=77002")).toEqual({ zip: "77002" });
    expect(decodeMapHash("#q=Pasadena%2C%20TX")).toEqual({
      q: "Pasadena, TX",
    });
    expect(decodeMapHash("#zip=7700")).toBeNull();
    expect(decodeMapHash("#q=%E0%A4%A")).toBeNull();
    expect(decodeMapHash("#tool")).toBeNull();
    expect(decodeMapHash("#q=")).toBeNull();
  });
  it("round trip", () => {
    expect(decodeMapHash(encodeMapHash({ q: "Fort Bend & Co" }))).toEqual({
      q: "Fort Bend & Co",
    });
    expect(encodeMapHash({ zip: "02108" })).toBe("#zip=02108");
  });
});

describe("search matching", () => {
  it("county type is read in any letter case", () => {
    expect(countyQuery("Fort Bend County")).toEqual({
      key: "fort bend",
      typed: true,
    });
    expect(countyQuery("harris county")).toEqual({
      key: "harris",
      typed: true,
    });
    expect(countyQuery("Orleans Parish").typed).toBe(true);
    expect(countyQuery("Pasadena")).toEqual({ key: "pasadena", typed: false });
  });
  it("city = place name, county = primary county (without its ending)", () => {
    const zips = [
      rec("77501", { city: "Pasadena" }),
      rec("77002"),
      rec("77406", { city: "Richmond", county: "Fort Bend County" }),
    ];
    expect(matchInState(zips, "pasadena", "city").map((z) => z.zip)).toEqual([
      "77501",
    ]);
    expect(matchInState(zips, "fort bend", "county").map((z) => z.zip)).toEqual(
      ["77406"],
    );
  });
});

describe("facts", () => {
  it("density only for area ZIPs with land", () => {
    expect(density(rec("1", { pop: 1000, landSqMi: 2 }))).toBe(500);
    expect(density(rec("1", { landSqMi: 0 }))).toBeNull();
    expect(density(rec("1", { type: "po" }))).toBeNull();
    expect(density(rec("1", { pop: null }))).toBeNull();
  });
  it("group totals count PO Box ZIPs but sum area ZIPs only", () => {
    const t = groupTotals([
      rec("1", { pop: 10, landSqMi: 1 }),
      rec("2", { pop: null, landSqMi: 2 }),
      rec("3", { type: "po", pop: 999 }),
    ]);
    expect(t).toEqual({ zips: 3, area: 2, po: 1, population: 10, landSqMi: 3 });
  });
  it("ZIPs in a box, sort, region under a point", () => {
    const zips = [
      rec("00001", { lng: 0.5, lat: 0.5, city: "B", pop: 5 }),
      rec("00002", { lng: 5, lat: 5, city: "A", pop: null }),
    ];
    expect(zipsInBox(zips, [0, 0, 1, 1]).map((z) => z.zip)).toEqual(["00001"]);
    expect(sortZips(zips, "city", 1)[0].zip).toBe("00002");
    expect(sortZips(zips, "pop", -1)[0].zip).toBe("00001");
    const outlines = new Map([
      ["aa", square(0, 0)],
      ["bb", square(4, 4, 2)],
    ]);
    expect(regionAt({ lng: 5, lat: 5 }, outlines)).toBe("bb");
    expect(regionAt({ lng: 9, lat: 9 }, outlines)).toBeNull();
  });
});

describe("scene boxes", () => {
  const shapes = new Map([
    ["00001", square(0, 0)],
    ["00002", square(1, 0)],
  ]);
  const scene = {
    area: [
      { zip: rec("00001", { lng: 0.5, lat: 0.5 }), paint: "plain", rank: 0 },
      { zip: rec("00002", { lng: 1.5, lat: 0.5 }), paint: "plain", rank: 0 },
    ],
    po: [],
  } as unknown as MapScene;
  it("box of ZIPs uses shapes when loaded, points otherwise", () => {
    expect(
      boxOfZips(
        scene.area.map((s) => s.zip),
        shapes,
      ),
    ).toEqual([0, 0, 2, 1]);
    expect(boxOfZips([rec("x", { lng: 3, lat: 4 })], null)).toEqual([
      3, 4, 3, 4,
    ]);
  });
  it("focus box grows by the neighbors", () => {
    const one = focusBox(scene, "00001", [], shapes, 0)!;
    const both = focusBox(scene, "00001", ["00002"], shapes, 0)!;
    expect(one[2]).toBeCloseTo(1);
    expect(both[2]).toBeCloseTo(2);
    expect(focusBox(scene, "nope", [], shapes, 0)).toBeNull();
  });
});

describe("ZIPs in view export", () => {
  it("columns, text ZIP, empty cells for PO Box ZIPs", () => {
    const area = mapExportCells(rec("01001", { pop: 17000, landSqMi: 11.2 }));
    expect(area).toEqual([
      "01001",
      "Area",
      "Houston",
      "TX",
      "Harris County",
      "48201",
      11.2,
      17000,
    ]);
    const po = mapExportCells(rec("77001", { type: "po", pop: 5 }));
    expect(po.slice(6)).toEqual(["", ""]);
    const csv = cellsToCsv(MAP_EXPORT_HEADER, [area]);
    expect(csv.split("\r\n")[1].startsWith("01001,Area")).toBe(true);
    expect(mapExportFileName("tx", "xlsx")).toBe("areazips-zip-map-tx.xlsx");
    expect(mapExportFileName(null, "csv")).toBe("areazips-zip-map-us.csv");
  });
});

describe("county split file", () => {
  it("decodes HUD and land shares with names", () => {
    const d = decodeCountySplits({
      hud: "2026 Q2",
      note: null,
      counties: [
        ["48201", "Harris County"],
        ["48157", "Fort Bend County"],
      ],
      zips: {
        "77007": [
          [
            [0, 0.9, 0.91],
            [1, 0.1, 0.09],
          ],
          [[0, 1]],
        ],
      },
    });
    expect(d.hudVersion).toBe("2026 Q2");
    expect(d.zips.get("77007")!.hud).toEqual([
      { fips: "48201", name: "Harris County", share: 0.9 },
      { fips: "48157", name: "Fort Bend County", share: 0.1 },
    ]);
  });
});
