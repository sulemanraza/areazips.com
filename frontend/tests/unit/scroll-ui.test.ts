import { describe, expect, it } from "vitest";
import {
  backToTopVisible,
  boxesOverlap,
  headerVisible,
  inViewport,
  type HeaderState,
} from "@/lib/ui/scroll-ui";

const box = (left: number, top: number, w: number, h: number) => ({
  left,
  top,
  right: left + w,
  bottom: top + h,
});

describe("boxesOverlap / inViewport", () => {
  it("detects shared area only", () => {
    expect(boxesOverlap(box(0, 0, 10, 10), box(5, 5, 10, 10))).toBe(true);
    expect(boxesOverlap(box(0, 0, 10, 10), box(10, 0, 10, 10))).toBe(false);
  });
  it("knows when a box is on screen", () => {
    expect(inViewport(box(0, -50, 10, 60), 800)).toBe(true);
    expect(inViewport(box(0, 800, 10, 60), 800)).toBe(false);
  });
});

describe("headerVisible", () => {
  const base: HeaderState = {
    visible: true,
    y: 2000,
    dir: 0,
    headerH: 68,
    toolInView: false,
    toolUnderHeader: false,
    pinned: false,
  };
  it("hides going down, shows going up away from tools", () => {
    expect(headerVisible({ ...base, dir: 1 })).toBe(false);
    expect(headerVisible({ ...base, visible: false, dir: -1 })).toBe(true);
  });
  it("is never shown while a tool box is on screen", () => {
    expect(
      headerVisible({ ...base, visible: false, dir: -1, toolInView: true }),
    ).toBe(false);
    // Also when it was visible before the tool came into view.
    expect(headerVisible({ ...base, dir: -1, toolInView: true })).toBe(false);
    expect(headerVisible({ ...base, dir: 0, toolInView: true })).toBe(false);
  });
  it("never sits over a tool box, unless focused", () => {
    expect(headerVisible({ ...base, dir: -1, toolUnderHeader: true })).toBe(
      false,
    );
    expect(
      headerVisible({ ...base, toolUnderHeader: true, pinned: true }),
    ).toBe(true);
  });
  it("shows at the top of the page", () => {
    expect(headerVisible({ ...base, visible: false, y: 0, dir: 1 })).toBe(true);
  });
});

describe("backToTopVisible", () => {
  const btn = box(1220, 840, 44, 44);
  it("waits for about one screen of scrolling", () => {
    expect(backToTopVisible(300, 900, btn, [])).toBe(false);
    expect(backToTopVisible(900, 900, btn, [])).toBe(true);
  });
  it("hides while it would cover a tool box", () => {
    expect(backToTopVisible(2000, 900, btn, [box(32, 100, 1216, 885)])).toBe(
      false,
    );
  });
});
