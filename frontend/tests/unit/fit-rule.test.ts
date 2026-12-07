import { describe, expect, it } from "vitest";
import { fitBoxView, fitCamera, FOCUS_ROOM, homeRoom } from "@/lib/map/map-fit";
import { makeProjection, viewOfCamera } from "@/lib/map/map-view";
import { MAP_FIT_PADDING } from "@/lib/site";

const TX: [number, number, number, number] = [-106.65, 25.84, -93.51, 36.5];
const origin = { lat: 31.17, lng: -100.08 };

describe("one fit rule for both maps", () => {
  it("home room: the scene's own padding, else the usual search room", () => {
    expect(homeRoom(0.03)).toEqual({ scale: 1, pad: 0.03 });
    expect(homeRoom()).toEqual({ scale: MAP_FIT_PADDING, pad: 0.06 });
    expect(FOCUS_ROOM).toEqual({ scale: 1, pad: 0.06 });
  });

  it("the street camera shows the same view as the SVG map's fit", () => {
    const px = { w: 900, h: 600 };
    const proj = makeProjection(origin);
    const svg = fitBoxView(TX, proj, px.w / px.h, homeRoom(0.03));
    const back = viewOfCamera(
      fitCamera(TX, px, homeRoom(0.03), origin),
      px,
      proj,
    );
    for (let i = 0; i < 4; i++)
      expect(Math.abs(back[i] - svg[i])).toBeLessThan(svg[2] * 1e-6 + 1e-6);
  });

  it("a 3 % room fills 94 % of the limiting side", () => {
    const proj = makeProjection(origin);
    const v = fitBoxView(TX, proj, 1.5, homeRoom(0.03));
    const [x0] = proj.project([TX[0], TX[3]]);
    const [x1] = proj.project([TX[2], TX[1]]);
    const [, y0] = proj.project([TX[0], TX[3]]);
    const [, y1] = proj.project([TX[2], TX[1]]);
    const fill = Math.max((x1 - x0) / v[2], (y1 - y0) / v[3]);
    expect(fill).toBeGreaterThan(0.94);
  });
});
