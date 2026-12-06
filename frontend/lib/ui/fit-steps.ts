/**
 * "Compact by need" for the tool panels (SR 2026-12-06): a panel shows the
 * normal design while its content fits; only while it overflows does it take
 * the next step, in this order. Steps go on the panel as data-fit="space help
 * …"; the CSS (styles/tool-layout/help-smart.css and the tool files) reads them.
 */

import rules from "./fit-rules.json";

/**
 * space: tighter paddings / gaps / controls · help: helper texts (hints, panel
 * feet) into "?" tips next to their label · notes: the small notes of options
 * and figure cards too · dup: hide what the stats bar already shows · text:
 * smaller text (never below 13 px, small labels 12 px).
 */
const FIT_STEPS = ["space", "help", "notes", "dup", "text"];

/**
 * Boxes that may scroll inside a panel (long result lists / tables, user
 * lists, text fields) and the most free room a panel that hides something may
 * keep. One list for the app and the e2e checks (fit-rules.json).
 */
const SCROLL_OK = rules.scrollOk.join(", ");
const ROOM_MAX_PX = rules.roomMaxPx;

type PanelBox = { el: HTMLElement; leaf: boolean };

/**
 * The boxes inside `root`, without going into scroll boxes (one block each:
 * their rows can be thousands) or popovers (top layer, they take no room).
 */
function* boxesOf(root: Element): Generator<PanelBox> {
  for (const child of root.children) {
    const el = child as HTMLElement;
    if (el.matches("[popover]")) continue;
    const block = el.matches(SCROLL_OK);
    yield {
      el,
      leaf: block || !el.children.length || el.matches("button, svg"),
    };
    if (!block) yield* boxesOf(el);
  }
}

/** True when the panel, or a box inside it that may not scroll, overflows. */
function overflows(panel: HTMLElement): boolean {
  if (panel.scrollHeight > panel.clientHeight + 1) return true;
  for (const { el } of boxesOf(panel)) {
    // Hidden and screen-reader-only (1 px) boxes; boxes that may scroll.
    if (el.clientHeight < 2 || el.matches(SCROLL_OK)) continue;
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const oy = getComputedStyle(el).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "hidden") return true;
  }
  return false;
}

/** Tallest free vertical stretch in a panel (px): between its boxes or below the last. */
function freeRoom(panel: HTMLElement): number {
  const top = panel.getBoundingClientRect().top;
  const spans: [number, number][] = [];
  for (const { el, leaf } of boxesOf(panel)) {
    if (!leaf) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 1 && r.height > 1) spans.push([r.top - top, r.bottom - top]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  let end = 0;
  let gap = 0;
  for (const [a, b] of spans) {
    gap = Math.max(gap, a - end);
    end = Math.max(end, b);
  }
  return Math.max(gap, panel.clientHeight - end);
}

/** Writes steps on a panel (data-fit), or removes the attribute when none. */
export function markSteps(el: HTMLElement, steps: Iterable<string>): void {
  const list = [...steps].join(" ");
  if (list) el.dataset.fit = list;
  else delete el.dataset.fit;
}

/** Puts the steps on the panel; true when it fits then. */
function fitsWith(panel: HTMLElement, steps: string[]): boolean {
  markSteps(panel, steps);
  return !overflows(panel);
}

/**
 * The panel fits with `steps` but hides something and has lots of room left:
 * show hidden things again where it still fits (smaller text instead).
 */
function giveBack(panel: HTMLElement, steps: string[]): string[] {
  let best = steps;
  for (const h of ["dup", "notes", "help"]) {
    if (!best.includes(h) || freeRoom(panel) <= ROOM_MAX_PX) continue;
    const without = best.filter((s) => s !== h);
    const withText = [...new Set([...without, "text"])];
    best = [without, withText].find((t) => fitsWith(panel, t)) ?? best;
    markSteps(panel, best);
  }
  return best;
}

/** The fewest steps (from none upwards) with which the panel fits. */
function climb(panel: HTMLElement): string[] {
  let n = 0;
  while (n < FIT_STEPS.length && !fitsWith(panel, FIT_STEPS.slice(0, n))) n++;
  const steps = FIT_STEPS.slice(0, n);
  markSteps(panel, steps);
  return steps;
}

/** The panel's steps stay: they fit, one step less does not, no big free room. */
function stillRight(panel: HTMLElement, now: string[]): boolean {
  if (!now.length) return fitsWith(panel, now);
  return (
    !fitsWith(panel, now.slice(0, -1)) &&
    fitsWith(panel, now) &&
    freeRoom(panel) <= ROOM_MAX_PX
  );
}

/**
 * Fits the panel; returns the steps used. Most runs keep the steps it has
 * (one to three checks); otherwise it climbs from none, then hidden things
 * come back where the room allows (giveBack).
 */
export function fitPanel(panel: HTMLElement): string[] {
  const now = panel.dataset.fit?.split(" ") ?? [];
  return stillRight(panel, now) ? now : giveBack(panel, climb(panel));
}
