// Smart tool height check (shared by panels.mjs and manual runs): in a tool box,
// every control is fully visible without scrolling anything, except inside the
// allowed result lists / tables. Runs in the page (pass to page.evaluate).

import { readFileSync } from "node:fs";

/** Same rules as the app (frontend/lib/ui/fit-rules.json). */
const RULES = JSON.parse(
  readFileSync(new URL("../../lib/ui/fit-rules.json", import.meta.url), "utf8"),
);
/** Scroll boxes that may scroll: long result lists, tables, user lists, text fields. */
export const ALLOWED_SCROLL = RULES.scrollOk;

/** In-page check; returns the problems found (empty = all fits). */
export function fitProblems(allowed) {
  const tool = document.querySelector("[data-tool]");
  const t = tool.getBoundingClientRect();
  const problems = [];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    return getComputedStyle(el).visibility !== "hidden";
  };
  const isAllowed = (el) => allowed.some((sel) => el.closest(sel));
  // 1. Scroll boxes that overflow but are not allowed to.
  for (const el of tool.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll)/.test(cs.overflowY)) continue;
    if (el.scrollHeight > el.clientHeight + 1 && visible(el) && !isAllowed(el))
      problems.push(
        `scrolls: ${describe(el)} (+${el.scrollHeight - el.clientHeight}px)`,
      );
  }
  // 2. Controls not fully inside the tool and their scroll box.
  const controls = tool.querySelectorAll(
    'button, input, select, textarea, a[href], [role="tab"], .totals dd',
  );
  for (const el of controls) {
    if (!visible(el) || isAllowed(el)) continue;
    if (
      el.closest(
        "[popover]:not(:popover-open), details:not([open]) > :not(summary)",
      )
    )
      continue;
    const r = el.getBoundingClientRect();
    if (
      r.top < t.top - 1 ||
      r.bottom > t.bottom + 1 ||
      r.left < t.left - 1 ||
      r.right > t.right + 1
    )
      problems.push(`outside tool: ${describe(el)}`);
  }
  return problems;

  function describe(el) {
    const name =
      el.getAttribute("aria-label") ||
      el.textContent?.trim().slice(0, 24) ||
      "";
    const cls =
      typeof el.className === "string" ? el.className.split(" ")[0] : "";
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${el.id ? "#" + el.id : ""} "${name}"`;
  }
}

/**
 * In-page: visible UI text smaller than 12 px inside the tool (map drawing
 * labels in the SVG / street map are not UI text and are skipped).
 */
export function smallText() {
  const tool = document.querySelector("[data-tool]");
  const out = [];
  for (const el of tool.querySelectorAll("*")) {
    if (el.closest(".zmap, .street-map, [popover]:not(:popover-open)"))
      continue;
    const own = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    if (!own) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue; // hidden / screen reader only
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden") continue;
    const px = parseFloat(cs.fontSize);
    if (px < 12)
      out.push(
        `${px}px "${el.textContent.trim().slice(0, 24)}" (${el.tagName.toLowerCase()}.${el.className})`,
      );
  }
  return out;
}

/**
 * In-page: panels that hide content (compact steps help / dup) while a free
 * stretch taller than `max` px is left in them. Same measure as freeRoom in
 * lib/ui/fit-steps.ts (scroll boxes count as one block, popovers skipped).
 */
export function hiddenWithRoom([scrollOk, max]) {
  const ok = scrollOk.join(", ");
  const boxes = (root) =>
    [...root.children].flatMap((el) => {
      if (el.matches("[popover]")) return [];
      const block = el.matches(ok);
      const leaf = block || !el.children.length || el.matches("button, svg");
      return [...(leaf ? [el] : []), ...(block ? [] : boxes(el))];
    });
  const out = [];
  for (const panel of document.querySelectorAll("[data-tool] .split-body")) {
    const steps = panel.dataset.fit ?? "";
    if (panel.hidden || !/help|notes|dup/.test(steps)) continue;
    const top = panel.getBoundingClientRect().top;
    const spans = boxes(panel)
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 1 && r.height > 1)
      .map((r) => [r.top - top, r.bottom - top])
      .sort((a, b) => a[0] - b[0]);
    let end = 0;
    let gap = 0;
    for (const [a, b] of spans) {
      gap = Math.max(gap, a - end);
      end = Math.max(end, b);
    }
    gap = Math.max(gap, panel.clientHeight - end);
    if (gap > max)
      out.push(`${panel.id} [${steps}] has ${Math.round(gap)} px free`);
  }
  return out;
}

/** Arguments for hiddenWithRoom (page.evaluate takes one). */
export const ROOM_ARGS = [RULES.scrollOk, RULES.roomMaxPx];

/** In-page: visible "?" tips without a visible label next to them (same parent). */
export function loneTips() {
  const out = [];
  for (const q of document.querySelectorAll("[data-tool] .help-q")) {
    if (!q.offsetWidth) continue;
    const label = [...q.parentElement.childNodes]
      .filter(
        (n) => n !== q && !(n instanceof Element && n.matches("[popover]")),
      )
      .filter((n) => (n instanceof Element ? n.offsetWidth > 0 : true))
      .map((n) => n.textContent.trim())
      .join("");
    if (!label) out.push(`lone "?": ${q.getAttribute("aria-label")}`);
  }
  return out;
}

/** Node side: wait until the panel grid animation is done (map width still for 8 frames). */
export async function gridSettled(p) {
  // grid animation done: map width unchanged for 8 frames
  await p.waitForFunction(
    () =>
      new Promise((r) => {
        const el = document.querySelector(".mapbox");
        let last = -1,
          same = 0;
        const tick = () => {
          const w = el.getBoundingClientRect().width;
          same = w === last ? same + 1 : 0;
          last = w;
          if (same >= 8) r(true);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/**
 * lng/lat box [w, s, e, n] of the shapes `sel` on the SVG map (its flat
 * projection: lng and lat are linear in x and y, data-bbox = the visible box).
 */
export const svgShapeBox = (p, sel = ".zmap path.zp.on") =>
  p.evaluate((sel) => {
    const svg = document.querySelector(".zmap");
    const m = svg.getBoundingClientRect();
    const [w, s, e, n] = svg.dataset.bbox.split(",").map(Number);
    const r = [...document.querySelectorAll(sel)].map((x) =>
      x.getBoundingClientRect(),
    );
    const lng = (x) => w + ((x - m.left) / m.width) * (e - w);
    const lat = (y) => n - ((y - m.top) / m.height) * (n - s);
    return [
      lng(Math.min(...r.map((b) => b.left))),
      lat(Math.max(...r.map((b) => b.bottom))),
      lng(Math.max(...r.map((b) => b.right))),
      lat(Math.min(...r.map((b) => b.top))),
    ];
  }, sel);

/**
 * How a lng/lat box sits in a map's visible box: `fill` = share of the
 * map's width or height it covers (the larger), `inside` = not cut off.
 * Street map: Mercator heights; SVG map: flat.
 */
export function fillOf(box, view, mercator) {
  const y = mercator
    ? (d) => Math.log(Math.tan(Math.PI / 4 + (d * Math.PI) / 360))
    : (d) => d;
  const [w, s, e, n] = view;
  const fill = Math.max(
    (box[2] - box[0]) / (e - w),
    (y(box[3]) - y(box[1])) / (y(n) - y(s)),
  );
  const tol = 0.002 * (e - w);
  const inside =
    box[0] >= w - tol &&
    box[2] <= e + tol &&
    box[1] >= s - tol &&
    box[3] <= n + tol;
  return { fill, inside };
}

/** Fill of `box` on the street map now (its data-bbox is the visible box). */
export async function streetFill(p, box) {
  const view = (await p.getAttribute(".street-map", "data-bbox"))
    .split(",")
    .map(Number);
  return fillOf(box, view, true);
}

/** Share of the map box (width or height) the shapes `sel` fill together (SVG map). */
export const mapFill = (p, sel = ".zmap path.zp.on") =>
  p.evaluate((sel) => {
    const m = document.querySelector(".zmap").getBoundingClientRect();
    const r = [...document.querySelectorAll(sel)].map((e) =>
      e.getBoundingClientRect(),
    );
    const w =
      Math.max(...r.map((b) => b.right)) - Math.min(...r.map((b) => b.left));
    const h =
      Math.max(...r.map((b) => b.bottom)) - Math.min(...r.map((b) => b.top));
    return Math.max(w / m.width, h / m.height);
  }, sel);

/** Scroll the tool to the middle of the screen (like the jump links), wait for the header. */
export async function toToolCenter(p) {
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const t = document.querySelector("[data-tool]").getBoundingClientRect();
    scrollTo(0, t.top + scrollY - Math.max(0, (innerHeight - t.height) / 2));
  });
  await p.waitForTimeout(350);
}

/** Click without Playwright's scroll-into-view (the page must stay put). */
export const press = (p, sel) => p.$eval(sel, (b) => b.click());
