import { describe, expect, it } from "vitest";
import {
  LAUNCH_CITIES,
  LAUNCH_STATE_CODES,
  cityPath,
  getCity,
  getLaunchStates,
  getState,
  hasStatePage,
  statePath,
} from "@/lib/us/locations";

describe("launch locations", () => {
  it("has 5 states and 15 cities, as in PAGES.md", () => {
    expect(LAUNCH_STATE_CODES).toHaveLength(5);
    expect(LAUNCH_CITIES).toHaveLength(15);
  });

  it("knows the name of every launch state (data/{country}/launch.json stateNames)", () => {
    for (const state of getLaunchStates()) expect(state.name).toBeTruthy();
  });

  it("knows the state name of every launch city", () => {
    for (const city of LAUNCH_CITIES)
      expect(getState(city.state)).toBeDefined();
  });

  it("has unique city URLs with lowercase slugs", () => {
    const paths = LAUNCH_CITIES.map(cityPath);
    expect(new Set(paths).size).toBe(paths.length);
    for (const city of LAUNCH_CITIES)
      expect(city.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it("builds paths with trailing slashes", () => {
    expect(statePath("tx")).toBe("/zip-codes/tx/");
    expect(
      cityPath({ slug: "san-antonio", name: "San Antonio", state: "tx" }),
    ).toBe("/zip-codes/tx/san-antonio/");
  });

  it("separates states with and without a page", () => {
    expect(hasStatePage("tx")).toBe(true);
    expect(hasStatePage("ga")).toBe(false);
    expect(getLaunchStates().map((s) => s.code)).toEqual([
      ...LAUNCH_STATE_CODES,
    ]);
  });

  it("returns undefined for unknown codes", () => {
    expect(getState("zz")).toBeUndefined();
    expect(getCity("tx", "atlantis")).toBeUndefined();
    expect(getCity("ca", "houston")).toBeUndefined();
  });
});
