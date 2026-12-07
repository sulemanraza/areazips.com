import { describe, expect, it } from "vitest";
import { pinClearBox, zipsUnderPins } from "@/lib/map/pin-clear";

describe("pin clear area", () => {
  it("covers the pin and a label as wide as its text", () => {
    const {
      left: l,
      top: t,
      right: r,
      bottom: b,
    } = pinClearBox({
      x: 100,
      y: 100,
      label: "New York City",
    });
    expect(r - l).toBeGreaterThan(13 * 7);
    expect(t).toBeLessThan(100 - 45);
    expect(b).toBeGreaterThan(100);
    const small = pinClearBox({ x: 0, y: 0, label: "" });
    expect(small.right - small.left).toBeGreaterThanOrEqual(22);
  });

  it("hides only squares that touch a pin or its label", () => {
    const pins = [{ x: 200, y: 200, label: "Houston" }];
    const under = zipsUnderPins(
      [
        { zip: "77001", x: 200, y: 190 }, // on the pin
        { zip: "77201", x: 215, y: 160 }, // on the label
        { zip: "77202", x: 200, y: 260 }, // below the tip
        { zip: "77203", x: 300, y: 160 }, // right of the label
      ],
      pins,
      4.5,
    );
    expect([...under].sort()).toEqual(["77001", "77201"]);
    expect(zipsUnderPins([{ zip: "1", x: 0, y: 0 }], [], 4.5).size).toBe(0);
  });
});
