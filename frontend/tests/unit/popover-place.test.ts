/** Where a "?" tip / PNG options popover opens: measured height, never cut off. */
import { describe, expect, it } from "vitest";
import { popoverPlace, popoverTop } from "@/components/ui/usePopoverPlace";

describe("popoverTop", () => {
  const btn = { top: 300, bottom: 324 };
  it("below the button when it fits there", () => {
    expect(popoverTop(btn, 180, 700)).toBe(332);
  });
  it("above when there is no room below", () => {
    expect(popoverTop(btn, 180, 450)).toBe(300 - 8 - 180);
  });
  it("a tall tip near the top opens below, not cut off", () => {
    // The old fixed 140 px guess put this one above and cut its top off.
    expect(popoverTop({ top: 160, bottom: 184 }, 180, 900)).toBe(192);
  });
  it("taller than both sides: pinned inside the screen", () => {
    expect(popoverTop({ top: 200, bottom: 224 }, 400, 450)).toBe(450 - 8 - 400);
  });
});

describe("popoverPlace", () => {
  const tool = { left: 100, top: 50, right: 700, bottom: 650 };
  it("shifts left so it stays inside the box (never on its border / scrollbar)", () => {
    const at = popoverPlace(
      { left: 680, top: 100, right: 700, bottom: 120 },
      { w: 260, h: 80 },
      tool,
    );
    expect(at.left).toBe(700 - 8 - 260);
    expect(at.top).toBe(128);
  });
  it("never left of the box", () => {
    expect(
      popoverPlace(
        { left: 20, top: 100, right: 40, bottom: 120 },
        { w: 260, h: 80 },
        tool,
      ).left,
    ).toBe(108);
  });
  it("flips above near the bottom of the box", () => {
    expect(
      popoverPlace(
        { left: 200, top: 600, right: 220, bottom: 620 },
        { w: 260, h: 80 },
        tool,
      ).top,
    ).toBe(600 - 8 - 80);
  });
});
