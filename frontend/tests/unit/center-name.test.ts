import { describe, expect, it } from "vitest";
import { centerName } from "@/lib/search/search-view";

describe("centerName (GUI audit B)", () => {
  it("ZIP or place: Center N · text", () => {
    expect(centerName("77002", 0)).toBe("Center 1 · 77002");
    expect(centerName(" Katy, TX ", 1)).toBe("Center 2 · Katy, TX");
  });
  it("coordinates (map click, my location): Map point N", () => {
    expect(centerName("29.7604, -95.3698", 2)).toBe("Map point 3");
  });
});
