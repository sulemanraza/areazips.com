/** Where a "?" tip / PNG options popover opens: measured height, never cut off. */
import { describe, expect, it } from "vitest";
import { popoverTop } from "@/components/ui/usePopoverPlace";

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
