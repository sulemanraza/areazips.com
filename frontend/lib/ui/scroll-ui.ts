/**
 * Scroll rules for the page chrome (smart header, back-to-top button).
 * Pure functions: the components measure the page and ask these what to show.
 * Tool boxes (radius tool, later ZIP map / distance / county tools) carry the
 * `data-tool` attribute; the chrome must never cover them.
 */

/** Attribute that marks a tool box (map, table, exports) on any page. */
export const TOOL_BOX_ATTR = "data-tool";

/** Pixels of scrolling in one direction before the header reacts (no jitter). */
export const HEADER_SCROLL_SLACK_PX = 8;

export type Box = { top: number; bottom: number; left: number; right: number };

/** True when two screen boxes share any area. */
export function boxesOverlap(a: Box, b: Box): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  );
}

/** True when a box is at least partly inside a viewport of the given height. */
export function inViewport(b: Box, viewportH: number): boolean {
  return b.bottom > 0 && b.top < viewportH;
}

export type HeaderState = {
  /** Shown now. */
  visible: boolean;
  /** Page scroll (px from the top). */
  y: number;
  /** Direction of the last real scroll move: 1 down, -1 up, 0 none. */
  dir: -1 | 0 | 1;
  headerH: number;
  /** Any tool box inside the viewport. */
  toolInView: boolean;
  /** Any tool box in the strip the header would cover. */
  toolUnderHeader: boolean;
  /** Keyboard focus is in the header (or its menu is open). */
  pinned: boolean;
};

/**
 * Smart header: scrolls away going down, comes back going up, but is never
 * shown while a tool box is on screen (the tools use the whole screen height,
 * SR 2026-12-06) and never sits over a tool box. At the very top of the page
 * it is in its own place; focus in the header always shows it (keyboard).
 */
export function headerVisible(s: HeaderState): boolean {
  if (s.pinned) return true;
  if (s.toolUnderHeader) return false;
  if (s.y <= s.headerH) return true; // header is (nearly) in its own place
  if (s.toolInView) return false;
  if (s.dir > 0) return false;
  if (s.dir < 0) return true;
  return s.visible;
}

/**
 * Back-to-top button: shown after about one screen of scrolling, hidden while
 * it would cover a tool box (map buttons, street map switch, exports, table).
 */
export function backToTopVisible(
  y: number,
  viewportH: number,
  button: Box,
  tools: readonly Box[],
): boolean {
  if (y < viewportH * 0.9) return false;
  return !tools.some((t) => boxesOverlap(button, t));
}
