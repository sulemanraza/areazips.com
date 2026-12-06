/** State fit box (outline, date line) and the street style filter repair. */
import { describe, expect, it } from "vitest";
import { boxOfPolygons } from "@/lib/map/map-scene";
import { boxContains } from "@/lib/map/map-view";
import {
  fixStreetStyle,
  nullSafeComparisons,
} from "@/lib/map/street-style-fix";
import type { Polygon } from "@/lib/search/geo";

const square = (x: number, y: number, s: number): Polygon => [
  [
    [x, y],
    [x + s, y],
    [x + s, y + s],
    [x, y],
  ],
];

describe("boxOfPolygons", () => {
  it("box of the outer rings", () => {
    expect(boxOfPolygons([square(-94, 33, 3), square(-90, 35, 1)])).toEqual([
      -94, 33, -89, 36,
    ]);
    expect(boxOfPolygons([])).toBeNull();
  });
  it("Alaska-like outline across the 180° line stays in one piece", () => {
    const box = boxOfPolygons([square(-170, 60, 10), square(172, 52, 5)])!;
    expect(box[0]).toBeCloseTo(-188);
    expect(box[2]).toBeCloseTo(-160);
  });
});

describe("street style filter repair", () => {
  const shield = ["<=", ["get", "ref_length"], 6];
  it("missing values keep the filter false, without null", () => {
    expect(nullSafeComparisons(shield)).toEqual([
      "<=",
      ["coalesce", ["get", "ref_length"], 1e9],
      6,
    ]);
    expect(nullSafeComparisons([">", ["get", "x"], 2])).toEqual([
      ">",
      ["coalesce", ["get", "x"], -1e9],
      2,
    ]);
  });
  it("nested in all / match, other expressions unchanged", () => {
    const f = [
      "all",
      shield,
      ["match", ["get", "network"], ["us-interstate"], true, false],
    ];
    const out = nullSafeComparisons(f) as unknown[];
    expect(out[1]).toEqual(nullSafeComparisons(shield));
    expect(out[2]).toEqual(f[2]);
    expect(nullSafeComparisons(["==", ["get", "class"], "motorway"])).toEqual([
      "==",
      ["get", "class"],
      "motorway",
    ]);
  });
  it("whole style: only filters change", () => {
    const style = {
      version: 8,
      layers: [{ id: "a" }, { id: "b", filter: shield }],
    };
    const out = fixStreetStyle(undefined, style);
    expect(out.layers[0]).toEqual({ id: "a" });
    expect(out.layers[1].filter).toEqual(nullSafeComparisons(shield));
    expect(style.layers[1].filter).toBe(shield); // input not changed
  });
});

describe("boxContains (refit on resize only while the whole area shows)", () => {
  const us: [number, number, number, number] = [-125, 24, -66, 50];
  it("the home view and anything bigger contain the area", () => {
    expect(boxContains([-126, 23, -65, 51], us)).toBe(true);
    expect(boxContains([-124.5, 24.2, -66.3, 49.8], us)).toBe(true); // 2% slack
  });
  it("a zoomed-in view does not", () => {
    expect(boxContains([-106, 26, -93, 37], us)).toBe(false);
  });
});
