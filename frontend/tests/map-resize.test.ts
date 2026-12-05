import { describe, expect, it } from "vitest";
import { resizeView, unitsPerPx, type ViewBox } from "@/lib/map-view";

describe("unitsPerPx", () => {
  it("uses the tighter side when box and view differ in shape", () => {
    const v: ViewBox = [0, 0, 491, 759];
    expect(unitsPerPx(v, 491, 759)).toBe(1);
    // Wide full-screen box, old tall view: the height decides (meet).
    expect(unitsPerPx(v, 1280, 900)).toBeCloseTo(759 / 900);
  });
  it("falls back to 1 before the box is measured", () => {
    expect(unitsPerPx([0, 0, 100, 100], 0, 0)).toBe(1);
  });
});

describe("resizeView", () => {
  it("keeps center and units per pixel, takes the new box shape", () => {
    const v: ViewBox = [100, 200, 500, 750];
    const out = resizeView(v, { w: 500, h: 750 }, { w: 1280, h: 900 });
    expect(out[2] / 1280).toBeCloseTo(1);
    expect(out[3] / 900).toBeCloseTo(1);
    expect(out[0] + out[2] / 2).toBeCloseTo(350);
    expect(out[1] + out[3] / 2).toBeCloseTo(575);
  });
  it("leaves the view alone for an empty box", () => {
    const v: ViewBox = [0, 0, 10, 10];
    expect(resizeView(v, { w: 10, h: 10 }, { w: 0, h: 0 })).toBe(v);
  });
});
