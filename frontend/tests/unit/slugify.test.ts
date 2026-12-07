import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/search/totals";

describe("slugify", () => {
  it("lowercase words joined by dashes", () => {
    expect(slugify("Fort Bend, TX")).toBe("fort-bend-tx");
    expect(slugify("  St. Louis  ")).toBe("st-louis");
  });
  it("a long name cut at 40 never ends (or starts) with a dash", () => {
    // The 40th character is the space before "Z": cut there, no "-" left.
    expect(slugify(`${"a".repeat(39)} Z`)).toBe("a".repeat(39));
    const s = slugify("Fort Bend County Municipal Utility District 12, TX");
    expect(s.length).toBeLessThanOrEqual(40);
    expect(s.endsWith("-")).toBe(false);
    expect(slugify("--Austin--", 40)).toBe("austin");
  });
});
