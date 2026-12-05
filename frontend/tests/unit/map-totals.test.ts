import { describe, expect, it } from "vitest";
import type { ZipHit, ZipRecord } from "@/lib/search/inclusion";
import {
  extendBounds,
  emptyBounds,
  fitView,
  makeProjection,
  panView,
  zoomView,
} from "@/lib/map/map-view";
import { computeTotals, formatPopulation } from "@/lib/search/totals";
import {
  filterByState,
  hitColorClass,
  nearbyZips,
  splitByType,
  stateFilterOptions,
} from "@/lib/search/search-view";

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

describe("search view helpers", () => {
  const hits = [
    hit({}),
    hit({ zip: "77005", type: "po" }),
    hit({ zip: "73301", state: "OK" }),
  ];
  it("filters by state and lists filter options", () => {
    expect(filterByState(hits, "ok").map((h) => h.zip.zip)).toEqual(["73301"]);
    expect(filterByState(hits, null)).toBe(hits);
    expect(stateFilterOptions(hits, "ca", { tx: "Texas" })).toEqual([
      ["ca", "CA"],
      ["ok", "OK"],
      ["tx", "Texas"],
    ]);
  });
  it("splits area and PO Box ZIPs", () => {
    const { area, po } = splitByType(hits);
    expect([area.length, po.length]).toEqual([2, 1]);
  });
  it("nearby = area ZIPs near a center that are not hits", () => {
    const zips = [
      hits[0].zip,
      { ...hits[0].zip, zip: "77010" },
      { ...hits[0].zip, zip: "99999", lat: 10 },
    ];
    expect(
      nearbyZips(zips, hits, [{ lat: 0, lng: 0 }], 5).map((z) => z.zip),
    ).toEqual(["77010"]);
  });
  it("color class: ring with one center, field color with several", () => {
    expect(hitColorClass({ ...hits[0], ringIndex: 2 }, null)).toBe("r2");
    expect(hitColorClass({ ...hits[0], centerIndex: 1 }, [0, 3])).toBe("k3");
  });
});
