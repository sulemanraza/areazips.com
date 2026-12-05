import { describe, expect, it } from "vitest";
import type { ZipHit, ZipRecord } from "@/lib/inclusion";
import {
  extendBounds,
  emptyBounds,
  fitView,
  makeProjection,
  panView,
  zoomView,
} from "@/lib/map-view";
import { computeTotals, formatPopulation } from "@/lib/totals";

describe("map view math", () => {
  const proj = makeProjection({ lat: 30, lng: -95 });
  it("projects the origin to 0,0 and back", () => {
    expect(proj.project([-95, 30])).toEqual([0, -0]);
    const p = proj.project([-94.5, 30.5]);
    const back = proj.unproject(p[0], p[1]);
    expect(back.lat).toBeCloseTo(30.5);
    expect(back.lng).toBeCloseTo(-94.5);
  });
  it("fits bounds to the screen aspect", () => {
    const b = extendBounds(emptyBounds(), 0, 0, 100);
    const v = fitView(b, 2, 0);
    expect(v[2] / v[3]).toBeCloseTo(2);
    expect(v[3]).toBeCloseTo(200);
  });
  it("zooms around a point and pans by pixels", () => {
    expect(zoomView([0, 0, 100, 50], 0.5, 0, 0)).toEqual([0, 0, 50, 25]);
    expect(panView([0, 0, 100, 50], 10, 0, 100)).toEqual([-10, 0, 100, 50]);
  });
});

function hit(zip: Partial<ZipRecord>): ZipHit {
  const z: ZipRecord = {
    zip: "77002",
    type: "area",
    state: "TX",
    city: "Houston",
    countyFips: "48201",
    county: "Harris County",
    lat: 0,
    lng: 0,
    landSqMi: 1,
    pop: 1000,
    ...zip,
  };
  return { zip: z, miles: 1, centerIndex: 0, ringIndex: 0 };
}

describe("computeTotals", () => {
  it("counts unique cities/counties/states and sums area population only", () => {
    const t = computeTotals([
      hit({}),
      hit({ zip: "77003", pop: 500 }),
      hit({ zip: "77004", pop: null }),
      hit({ zip: "77005", type: "po", pop: 9999, city: "Bellaire" }),
      hit({ zip: "73301", state: "OK", city: "Houston", countyFips: "40001" }),
    ]);
    expect(t).toEqual({
      zips: 5,
      cities: 3,
      counties: 2,
      states: 2,
      population: 2500,
      populationMissing: 1,
    });
  });
  it("formats population short", () => {
    expect(formatPopulation(36531)).toBe("37K");
    expect(formatPopulation(2412345)).toBe("2.41M");
    expect(formatPopulation(950)).toBe("950");
  });
});
