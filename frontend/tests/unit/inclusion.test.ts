import { describe, expect, it } from "vitest";
import type { Polygon } from "@/lib/search/geo";
import {
  findZipsInRadius,
  nearestCenter,
  shapeInsideCircle,
  shapeTouchesCircle,
  type ZipRecord,
} from "@/lib/search/inclusion";

const C = { lat: 30, lng: -95 };
// 1 mile ≈ 1/69 degree of latitude; longitude scaled by cos(30°).
const LNG_MI = 1 / (69 * Math.cos((30 * Math.PI) / 180));
const LAT_MI = 1 / 69;

function zip(
  z: string,
  eastMi: number,
  type: "area" | "po" = "area",
): ZipRecord {
  return {
    zip: z,
    type,
    state: "TX",
    city: "Test",
    countyFips: "48201",
    county: "Harris County",
    lat: C.lat,
    lng: C.lng + eastMi * LNG_MI,
    landSqMi: 1,
    pop: 100,
  };
}

/** Square ZIP shape from x0 to x1 miles east of C, 2 miles tall. */
function box(x0: number, x1: number): Polygon[] {
  const p = (x: number, y: number): [number, number] => [
    C.lng + x * LNG_MI,
    C.lat + y * LAT_MI,
  ];
  return [[[p(x0, -1), p(x1, -1), p(x1, 1), p(x0, 1), p(x0, -1)]]];
}

describe("shape tests", () => {
  it("any part: touches when the edge is inside the circle", () => {
    expect(shapeTouchesCircle(C, box(4, 8), 5)).toBe(true);
    expect(shapeTouchesCircle(C, box(6, 8), 5)).toBe(false);
  });
  it("any part: center inside the shape counts", () => {
    expect(shapeTouchesCircle(C, box(-20, 20), 1)).toBe(true);
  });
  it("entire: every corner must be inside", () => {
    expect(shapeInsideCircle(C, box(1, 3), 5)).toBe(true);
    expect(shapeInsideCircle(C, box(1, 6), 5)).toBe(false);
  });
});

describe("findZipsInRadius", () => {
  const zips = [
    zip("00001", 2),
    zip("00002", 6),
    zip("00003", 12),
    zip("00004", 3, "po"),
  ];
  const shapes = new Map<string, Polygon[]>([
    ["00001", box(1, 3)],
    ["00002", box(4.5, 7)], // point 6 mi, edge at 4.5 mi
    ["00003", box(11, 13)],
  ]);

  it("center mode uses the ZIP location only", () => {
    const hits = findZipsInRadius({
      zips,
      centers: [C],
      ringsMiles: [5],
      mode: "center",
    });
    expect(hits.map((h) => h.zip.zip)).toEqual(["00001", "00004"]);
  });
  it("any part adds ZIPs that touch the edge", () => {
    const hits = findZipsInRadius({
      zips,
      centers: [C],
      ringsMiles: [5],
      mode: "any",
      shapes,
    });
    expect(hits.map((h) => h.zip.zip)).toEqual(["00001", "00004", "00002"]);
  });
  it("entire drops ZIPs that stick out; PO Box ZIPs use their point", () => {
    const hits = findZipsInRadius({
      zips,
      centers: [C],
      ringsMiles: [6.5],
      mode: "entire",
      shapes,
    });
    expect(hits.map((h) => h.zip.zip)).toEqual(["00001", "00004"]);
  });
  it("rings: each ZIP gets the smallest ring it fits, rings in any order", () => {
    const hits = findZipsInRadius({
      zips,
      centers: [C],
      ringsMiles: [15, 5, 10],
      mode: "center",
    });
    const ring = Object.fromEntries(hits.map((h) => [h.zip.zip, h.ringIndex]));
    expect(ring).toEqual({ "00001": 0, "00004": 0, "00002": 1, "00003": 2 });
  });
  it("several centers: a ZIP is listed once, under its nearest center", () => {
    const far = { lat: C.lat, lng: C.lng + 12 * LNG_MI };
    const hits = findZipsInRadius({
      zips,
      centers: [C, far],
      ringsMiles: [5],
      mode: "center",
    });
    expect(hits.length).toBe(3);
    expect(hits.find((h) => h.zip.zip === "00003")?.centerIndex).toBe(1);
    expect(hits.find((h) => h.zip.zip === "00001")?.centerIndex).toBe(0);
  });
  it("is sorted nearest first and empty without centers or rings", () => {
    const hits = findZipsInRadius({
      zips,
      centers: [C],
      ringsMiles: [20],
      mode: "center",
    });
    expect(hits.map((h) => h.miles)).toEqual(
      [...hits.map((h) => h.miles)].sort((a, b) => a - b),
    );
    expect(
      findZipsInRadius({ zips, centers: [], ringsMiles: [5], mode: "center" }),
    ).toEqual([]);
    expect(
      findZipsInRadius({ zips, centers: [C], ringsMiles: [], mode: "center" }),
    ).toEqual([]);
  });
});

describe("nearestCenter", () => {
  it("picks the closest center", () => {
    const far = { lat: 31, lng: -95 };
    expect(nearestCenter({ lat: 30.9, lng: -95 }, [C, far])?.centerIndex).toBe(
      1,
    );
    expect(nearestCenter(C, [])).toBeNull();
  });
});
