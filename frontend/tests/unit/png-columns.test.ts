/** Map PNG sizes / layout and the saved bulk table columns. */
import { describe, expect, it } from "vitest";
import {
  fitText,
  fitViewBox,
  PNG_SIZES,
  pngLayout,
} from "@/lib/map/png-layout";
import { placeLabels } from "@/lib/map/picture-labels";
import { parseColumns } from "@/lib/ui/table-columns";
import {
  DATA_CREDITS,
  PNG_DATA_CREDITS,
  PNG_ZCTA_NOTE,
  ZCTA_NOTE,
} from "@/lib/site";

describe("map PNG layout", () => {
  it("screen view: 2× the map on screen, same shape, footer below", () => {
    const L = pngLayout({ size: "screen", title: "" }, { w: 800, h: 600 });
    expect(L.width).toBe(1600);
    expect(L.mapH).toBe(1200);
    expect(L.top).toBe(0);
    expect(L.height).toBe(1200 + L.footer);
  });
  it("screen view never wider than 2400 px", () => {
    expect(
      pngLayout({ size: "screen", title: "" }, { w: 1600, h: 800 }).width,
    ).toBe(2400);
  });
  it("paper sizes: exact page pixels at 150 dpi, title band only with a title", () => {
    for (const size of ["letter-p", "letter-l", "a4-p"] as const) {
      const [w, h] = PNG_SIZES[size].px!;
      const plain = pngLayout({ size, title: "" }, { w: 800, h: 600 });
      const titled = pngLayout({ size, title: "My map" }, { w: 800, h: 600 });
      expect([plain.width, plain.height]).toEqual([w, h]);
      expect([titled.width, titled.height]).toEqual([w, h]);
      expect(titled.top).toBeGreaterThan(0);
      expect(titled.mapH).toBe(plain.mapH - titled.top);
    }
    expect(PNG_SIZES["letter-p"].px).toEqual([1275, 1650]);
    expect(PNG_SIZES["a4-p"].px).toEqual([1240, 1754]);
  });
  it("view box grows to the paper shape around the same middle", () => {
    const [x, y, w, h] = fitViewBox([0, 0, 400, 300], 0.75);
    expect(w).toBe(400);
    expect(h).toBeCloseTo(533.33, 1);
    expect(y + h / 2).toBeCloseTo(150, 5);
    expect(x).toBe(0);
    const wide = fitViewBox([0, 0, 400, 300], 2);
    expect(wide[2]).toBe(600);
    expect(wide[0] + wide[2] / 2).toBe(200);
  });
  it("long text is cut with …", () => {
    const measure = (t: string) => t.length * 10;
    expect(fitText("short", 100, measure)).toBe("short");
    expect(fitText("a much longer line", 100, measure)).toBe("a much lo…");
  });
});

describe("saved table columns", () => {
  const known = ["from", "city", "km"];
  it("keeps only known ids, in table order", () => {
    expect(parseColumns('["km","x","from"]', known)).toEqual(["from", "km"]);
    expect(parseColumns("[]", known)).toEqual([]);
  });
  it("nothing usable saved: null (defaults)", () => {
    expect(parseColumns(null, known)).toBeNull();
    expect(parseColumns("not json", known)).toBeNull();
    expect(parseColumns('{"a":1}', known)).toBeNull();
  });
});

describe("picture ZIP labels", () => {
  it("a label that would cover another moves down a line", () => {
    const [a, b, c] = placeLabels(
      [
        { x: 0, y: 0 },
        { x: 5, y: 2 },
        { x: 500, y: 0 },
      ],
      40,
      10,
      4,
    );
    expect(a.x).toBe(4);
    expect(b.y - a.y).toBeGreaterThanOrEqual(10);
    expect(c.y).toBeCloseTo(a.y, 5); // far away: stays on its line
  });
});

describe("map PNG credits (SR 2026-12-06)", () => {
  it("the PNG footer keeps its own short wording, the website the long one", () => {
    expect(PNG_DATA_CREDITS).toBe("Data: US Census, HUD, GeoNames (CC BY 4.0)");
    expect(PNG_ZCTA_NOTE).toBe(
      "Map shapes: Census ZCTAs, not USPS delivery areas.",
    );
    expect(PNG_DATA_CREDITS).not.toBe(DATA_CREDITS);
    expect(PNG_ZCTA_NOTE).not.toBe(ZCTA_NOTE);
  });
});
