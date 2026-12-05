/** Short county names for the compact results table. */
import { describe, expect, it } from "vitest";
import { splitCountyName } from "@/lib/us/county-name";

describe("splitCountyName", () => {
  it.each([
    ["Harris County", "Harris", " County"],
    ["Orleans Parish", "Orleans", " Parish"],
    ["Juneau City and Borough", "Juneau", " City and Borough"],
    ["Bethel Census Area", "Bethel", " Census Area"],
    ["Capitol Planning Region", "Capitol", " Planning Region"],
    ["Anchorage Municipality", "Anchorage", " Municipality"],
    ["North Slope Borough", "North Slope", " Borough"],
    ["Richmond city", "Richmond city", ""],
    ["District of Columbia", "District of Columbia", ""],
    ["County", "County", ""],
  ])("%s → %s", (name, base, suffix) => {
    expect(splitCountyName(name)).toEqual([base, suffix]);
    expect(base + suffix).toBe(name);
  });
});
