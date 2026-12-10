import { describe, expect, it } from "vitest";
import { centerName } from "@/lib/search/search-view";

// No-break spaces inside the "Center N" / "Map point N" tag.
const plain = (s: string) => s.replace(/\u00a0/g, " ");

describe("centerName (GUI audit B)", () => {
  it("ZIP or place: Center N · text", () => {
    expect(centerName("77002", 0)).toBe("Center\u00a01 · 77002");
    expect(plain(centerName(" Katy, TX ", 1))).toBe("Center 2 · Katy, TX");
  });
  it("coordinates (map click, my location): Map point N", () => {
    expect(plain(centerName("29.7604, -95.3698", 2))).toBe("Map point 3");
  });
});
