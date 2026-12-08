import { describe, expect, it } from "vitest";
import { andList, listWithMore } from "@/lib/search/totals";
import { groupsLabel } from "@/lib/us/location-faq";

describe("text lists", () => {
  it("andList joins with commas and 'and'", () => {
    expect(andList([])).toBe("");
    expect(andList(["A"])).toBe("A");
    expect(andList(["A", "B", "C"])).toBe("A, B and C");
  });
  it("listWithMore names up to max, then 'and N more'", () => {
    expect(listWithMore(["A", "B"], 3)).toBe("A and B");
    expect(listWithMore(["A", "B", "C"], 3)).toBe("A, B and C");
    expect(listWithMore(["A", "B", "C", "D", "E"], 3)).toBe(
      "A, B, C and 2 more",
    );
  });
  it("groupsLabel: counties, or boroughs for NYC", () => {
    expect(groupsLabel(1, false)).toBe("1 county");
    expect(groupsLabel(3, false)).toBe("3 counties");
    expect(groupsLabel(5, true)).toBe("5 boroughs");
  });
});
