/** Tests for the /code-review fixes (2026-12-05), one block per finding. */
import { describe, expect, it } from "vitest";
import { publicDataFile, readJsonFile } from "@/lib/data/country-files";
import { statesNear, type StateInfo } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import { pasteRows } from "@/lib/search/search-view";
import {
  initialToolState,
  ringRanks,
  toolReducer,
  type ToolState,
} from "@/lib/search/tool-state";
import { formatPopulation } from "@/lib/search/totals";
import { splitTrailingState } from "@/lib/us/zip-input";

const states = readJsonFile<{ states: StateInfo[] }>(
  publicDataFile("states.json"),
).states;
const run = (s: ToolState, ...actions: Parameters<typeof toolReducer>[1][]) =>
  actions.reduce(toolReducer, s);

describe("1: point outside the US data", () => {
  it("finds no state file for an ocean point", () => {
    expect(statesNear(states, [{ lat: 10, lng: 10 }], 15)).toEqual([]);
    expect(statesNear(states, [{ lat: 0, lng: 0 }], 15)).toEqual([]);
  });
  it("still finds Texas for Houston", () => {
    expect(statesNear(states, [{ lat: 29.75, lng: -95.36 }], 15)).toContain(
      "tx",
    );
  });
});

describe("4: duplicate ring values", () => {
  it("keeps 3 rings when two values are equal", () => {
    const s = run(
      initialToolState(),
      { type: "setRingCount", count: 3 },
      { type: "setRing", index: 0, value: 5 },
      { type: "setRing", index: 1, value: 10 },
      { type: "setRing", index: 2, value: 20 },
      { type: "setRing", index: 1, value: 20 },
      { type: "sortRings" },
    );
    expect(s.rings).toEqual([5, 20, 20]);
  });
  it("returns the same state when already sorted", () => {
    const s = initialToolState();
    expect(toolReducer(s, { type: "sortRings" })).toBe(s);
  });
});

describe("5: panel ring colors follow size", () => {
  it("ranks rings like the sorted map rings", () => {
    expect(ringRanks([30, 10])).toEqual([1, 0]);
    expect(ringRanks([5, 10, 20])).toEqual([0, 1, 2]);
    expect(ringRanks([20, 5, 20])).toEqual([1, 0, 2]);
  });
});

describe("6: pasted distances follow the centers", () => {
  const rec = (zip: string, lat: number, lng: number) =>
    ({ zip, lat, lng }) as ZipRecord;
  const found = new Map([["77005", rec("77005", 29.72, -95.42)]]);
  it("recomputes for a new center", () => {
    const houston = pasteRows(["77005", "99999"], found, [
      { lat: 29.75, lng: -95.36 },
    ]);
    const dallas = pasteRows(["77005", "99999"], found, [
      { lat: 32.78, lng: -96.8 },
    ]);
    expect(houston[0].miles).toBeLessThan(10);
    expect(dallas[0].miles).toBeGreaterThan(200);
    expect(dallas[1]).toEqual({
      zip: "99999",
      record: null,
      centerIndex: null,
      miles: null,
    });
  });
});

describe("8: city and state without a comma", () => {
  it("splits a state code or name off the end", () => {
    expect(splitTrailingState("Austin TX", states)).toEqual({
      city: "Austin",
      state: "tx",
    });
    expect(splitTrailingState("Austin Texas", states)).toEqual({
      city: "Austin",
      state: "tx",
    });
    expect(splitTrailingState("Houston tx", states)?.state).toBe("tx");
    expect(splitTrailingState("Charleston West Virginia", states)).toEqual({
      city: "Charleston",
      state: "wv",
    });
  });
  it("leaves plain city names alone", () => {
    expect(splitTrailingState("Houston", states)).toBeNull();
    expect(splitTrailingState("Kansas City", states)).toBeNull();
    expect(splitTrailingState("Texas", states)).toBeNull();
  });
});

describe("9: population near one million", () => {
  it("switches to M when the K value would round to 1000", () => {
    expect(formatPopulation(999_600)).toBe("1.00M");
    expect(formatPopulation(999_400)).toBe("999K");
    expect(formatPopulation(1_000_000)).toBe("1.00M");
  });
});
