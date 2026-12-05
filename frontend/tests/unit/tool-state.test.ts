import { describe, expect, it } from "vitest";
import {
  initialToolState,
  startQueries,
  toShareState,
  toolReducer,
  type ToolState,
} from "@/lib/search/tool-state";
import { sortHits } from "@/lib/search/sort-hits";
import type { ZipHit } from "@/lib/search/inclusion";

const run = (s: ToolState, ...actions: Parameters<typeof toolReducer>[1][]) =>
  actions.reduce(toolReducer, s);

describe("toolReducer", () => {
  it("adds up to 10 centers and never removes the last one", () => {
    let s = initialToolState();
    for (let i = 0; i < 15; i++) s = toolReducer(s, { type: "addCenter" });
    expect(s.centers.length).toBe(10);
    s = run(initialToolState(), { type: "removeCenter", id: 0 });
    expect(s.centers.length).toBe(1);
  });
  it("ring count adds ordered defaults and trims", () => {
    const s = run(initialToolState(), { type: "setRingCount", count: 3 });
    expect(s.rings).toEqual([5, 10, 20]);
    expect(run(s, { type: "setRingCount", count: 1 }).rings).toEqual([5]);
  });
  it("rings are clamped and sorted on commit", () => {
    const s = run(
      initialToolState(),
      { type: "setRing", index: 0, value: 900 },
      { type: "sortRings" },
    );
    expect(s.rings).toEqual([10, 500]);
  });
  it("unit switch converts rings to the nearest 0.5", () => {
    expect(
      run(initialToolState(), { type: "setUnit", unit: "km" }).rings,
    ).toEqual([8, 16]);
  });
  it("placeCenter fills the first empty field, else the last", () => {
    let s = run(initialToolState(), { type: "addCenter" });
    s = toolReducer(s, {
      type: "placeCenter",
      point: { lat: 1, lng: 2 },
      query: "1, 2",
    });
    expect(s.centers[1].query).toBe("1, 2");
    s = toolReducer(s, {
      type: "placeCenter",
      point: { lat: 3, lng: 4 },
      query: "3, 4",
    });
    expect(s.centers[1].query).toBe("3, 4");
  });
  it("exclude / include many ZIPs and share state", () => {
    const s = run(
      initialToolState(),
      { type: "setExcluded", zips: ["77002", "77003"], excluded: true },
      { type: "setExcluded", zips: ["77002"], excluded: false },
    );
    expect(toShareState(s).excluded).toEqual(["77003"]);
  });
  it("restore uses the share link values", () => {
    const s = run(initialToolState(), {
      type: "restore",
      share: {
        centers: ["Austin, TX", "77002"],
        rings: [3],
        unit: "km",
        mode: "any",
      },
    });
    expect(s.centers.map((c) => [c.id, c.query])).toEqual([
      [0, "Austin, TX"],
      [1, "77002"],
    ]);
    expect([s.rings, s.unit, s.mode]).toEqual([[3], "km", "any"]);
  });
});

describe("sortHits", () => {
  const h = (zip: string, city: string, miles: number) =>
    ({
      zip: { zip, city, county: "", state: "TX" },
      miles,
      centerIndex: 0,
      ringIndex: 0,
    }) as unknown as ZipHit;
  it("sorts by column with distance as tie-break, both directions", () => {
    const list = [h("77003", "B", 2), h("77002", "A", 3), h("77004", "A", 1)];
    expect(sortHits(list, "city", 1).map((x) => x.zip.zip)).toEqual([
      "77004",
      "77002",
      "77003",
    ]);
    expect(sortHits(list, "miles", -1).map((x) => x.zip.zip)).toEqual([
      "77002",
      "77003",
      "77004",
    ]);
  });
});

describe("startQueries", () => {
  it("a share link always overrides the 77002 example", () => {
    expect(startQueries(null)).toEqual(["77002"]);
    expect(startQueries({ centers: ["Austin, TX"] })).toEqual(["Austin, TX"]);
    expect(startQueries({ centers: [] })).toEqual([""]);
    const s = toolReducer(initialToolState(), {
      type: "restore",
      share: { centers: [] },
    });
    expect(s.centers.map((c) => c.query)).toEqual([""]);
  });
});

describe("center lookups", () => {
  const first = (s: ToolState) => s.centers[0];
  it("starts with the example pending, then stores the answer", () => {
    let s = initialToolState();
    expect(first(s).pending).toBeNull(); // waits for the share-link check
    s = toolReducer(s, { type: "commit", id: 0 });
    expect(first(s).pending).toBe("77002");
    s = toolReducer(s, {
      type: "resolved",
      id: 0,
      query: "77002",
      point: { lat: 1, lng: 2 },
      error: null,
    });
    expect(first(s)).toMatchObject({
      pending: null,
      resolvedFor: "77002",
      point: { lat: 1, lng: 2 },
    });
  });
  it("drops answers for old text and skips unchanged text", () => {
    let s = run(
      initialToolState(),
      { type: "setQuery", id: 0, query: "Austin, TX" },
      { type: "commit", id: 0 },
    );
    s = toolReducer(s, {
      type: "resolved",
      id: 0,
      query: "77002",
      point: { lat: 1, lng: 2 },
      error: null,
    });
    expect(first(s).point).toBeNull();
    s = toolReducer(s, {
      type: "resolved",
      id: 0,
      query: "Austin, TX",
      point: { lat: 3, lng: 4 },
      error: null,
    });
    expect(
      toolReducer(s, { type: "commit", id: 0 }).centers[0].pending,
    ).toBeNull();
  });
  it("empty field: quiet on commit, error lookup on submit", () => {
    const s = run(
      initialToolState(),
      { type: "setQuery", id: 0, query: " " },
      { type: "commit", id: 0 },
    );
    expect(first(s)).toMatchObject({ pending: null, error: null, point: null });
    expect(toolReducer(s, { type: "submit" }).centers[0].pending).toBe("");
  });
  it("a placed point needs no lookup", () => {
    const s = toolReducer(initialToolState(), {
      type: "placeCenter",
      point: { lat: 1, lng: 2 },
      query: "1, 2",
    });
    expect(first(s)).toMatchObject({ pending: null, resolvedFor: "1, 2" });
  });
});
