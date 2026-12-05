import { describe, expect, it } from "vitest";
import {
  cameraOfView,
  makeProjection,
  resizeView,
  unitsPerPx,
  viewOfCamera,
  type ViewBox,
} from "@/lib/map/map-view";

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

describe("camera ⇄ SVG view", () => {
  const proj = makeProjection({ lat: 29.76, lng: -95.37 });
  it("round-trips center and zoom", () => {
    const cam = { center: { lat: 29.8, lng: -95.3 }, zoom: 11.4 };
    const px = { w: 800, h: 600 };
    const v = viewOfCamera(cam, px, proj);
    expect(v[2] / v[3]).toBeCloseTo(800 / 600);
    const back = cameraOfView(v, px.w, proj);
    expect(back.zoom).toBeCloseTo(11.4, 6);
    expect(back.center.lat).toBeCloseTo(29.8, 6);
    expect(back.center.lng).toBeCloseTo(-95.3, 6);
  });
  it("one zoom step halves the view width", () => {
    const px = { w: 800, h: 600 };
    const c = { lat: 29.76, lng: -95.37 };
    const a = viewOfCamera({ center: c, zoom: 10 }, px, proj);
    const b = viewOfCamera({ center: c, zoom: 11 }, px, proj);
    expect(b[2]).toBeCloseTo(a[2] / 2);
  });
});
