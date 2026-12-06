/**
 * "Compact by need" for the tool panels (SR 2026-12-06): a panel shows the
 * normal design while its content fits; only while it overflows does it take
 * the next step, in this order. Steps go on the panel as data-fit="space help
 * …"; the CSS (styles/tool-layout/help-smart.css and the tool files) reads them.
 */

/**
 * space: tighter paddings / gaps / controls · help: helper texts into "?" tips
 * next to their label · dup: hide what the stats bar already shows · text:
 * smaller text (never below 13 px, small labels 12 px).
 */
export const FIT_STEPS = ["space", "help", "dup", "text"] as const;

/**
 * Boxes that may scroll inside a panel (long result lists / tables, user
 * lists, text fields). Same list as tests/e2e/fit-check.mjs.
 */
export const SCROLL_OK =
  ".tbl-wrap, .county-zips-body, .paste-out, .share-box[data-many], .center-list, .numta, textarea";

/** True when the panel, or a box inside it that may not scroll, overflows. */
export function overflows(panel: HTMLElement): boolean {
  if (panel.scrollHeight > panel.clientHeight + 1) return true;
  for (const el of panel.querySelectorAll<HTMLElement>("*")) {
    // Skip hidden and screen-reader-only (1 px) boxes, and boxes that may scroll.
    if (el.clientHeight < 2 || el.closest(SCROLL_OK)) continue;
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const oy = getComputedStyle(el).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "hidden") return true;
  }
  return false;
}

/** Writes steps on a panel (data-fit), or removes the attribute when none. */
export function markSteps(el: HTMLElement, steps: Iterable<string>): void {
  const list = [...steps].join(" ");
  if (list) el.dataset.fit = list;
  else delete el.dataset.fit;
}

/** Steps that hide something (helper texts, duplicates). */
const HIDING = new Set<string>(["help", "dup"]);
/** A panel that hides something may not keep a free stretch taller than this. */
export const ROOM_MAX_PX = 80;

/**
 * Tallest free vertical stretch in a panel (px): between its visible boxes or
 * below the last one. Scroll boxes count as one block.
 */
export function freeRoom(panel: HTMLElement): number {
  const top = panel.getBoundingClientRect().top;
  const spans: [number, number][] = [];
  for (const el of panel.querySelectorAll<HTMLElement>("*")) {
    const inBox = el.parentElement?.closest(SCROLL_OK);
    if (inBox && panel.contains(inBox)) continue;
    const leaf = !el.children.length || el.matches(`${SCROLL_OK}, button, svg`);
    const r = el.getBoundingClientRect();
    if (leaf && r.width > 1 && r.height > 1)
      spans.push([r.top - top, r.bottom - top]);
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

/** Puts the steps on the panel; true when it fits then. */
function fitsWith(panel: HTMLElement, steps: string[]): boolean {
  markSteps(panel, steps);
  return !overflows(panel);
}

/**
 * The panel fits with `steps` but hides something and has lots of room left:
 * show hidden things again where it still fits (smaller text instead of
 * hiding, newest hiding step first).
 */
function giveBack(panel: HTMLElement, steps: string[]): string[] {
  let best = steps;
  for (const h of [...steps].reverse()) {
    if (!HIDING.has(h) || freeRoom(panel) <= ROOM_MAX_PX) continue;
    const without = best.filter((s) => s !== h);
    const tries = without.includes("text")
      ? [without]
      : [without, [...without, "text"]];
    const ok = tries.find((t) => fitsWith(panel, t));
    if (ok) best = ok;
    markSteps(panel, best);
  }
  return best;
}

/**
 * Steps (from none upwards) until the panel fits; returns the steps used.
 * Then hidden things come back where the room allows (giveBack).
 */
export function fitPanel(panel: HTMLElement): string[] {
  // No transitions while measuring: a padding still animating would lie.
  panel.dataset.fitting = "";
  try {
    for (let n = 0; n <= FIT_STEPS.length; n++) {
      const steps: string[] = FIT_STEPS.slice(0, n);
      if (fitsWith(panel, steps) || n === FIT_STEPS.length)
        return giveBack(panel, steps);
    }
    return [...FIT_STEPS];
  } finally {
    delete panel.dataset.fitting;
  }
}
