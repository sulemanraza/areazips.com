// Map fill at the smart-height sizes, on BOTH maps with ONE fit rule
// (lib/map/map-view.ts homeRoom / fitCamera): the ZIP map's US view (≥ 88 %),
// state and city pages (≥ 94 %, nothing cut) – panels open, closed, full
// screen, after a resize; the street map opened at the SVG map's camera and
// after its own Fit button. Split from panels-fit.mjs.
import { chromium } from "playwright-core";
import {
  gridSettled,
  mapFill,
  press,
  streetFill,
  svgShapeBox,
  toToolCenter,
} from "./fit-check.mjs";

const BASE = "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();
/** Same sizes as panels-fit.mjs (real browser areas, ≥ 1024 px). */
const FIT_SIZES = [
  [1280, 570],
  [1366, 620],
  [1536, 710],
  [1920, 920],
  [1024, 700],
  [1180, 750],
];

/** Street map on (shared camera) and settled. */
async function streetReady(p) {
  await press(p, "button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"][data-bbox]', {
    timeout: 30000,
  });
  let last = "";
  for (let i = 0; i < 30; i++) {
    const now = await p.getAttribute(".street-map", "data-bbox");
    if (now === last) return;
    last = now;
    await p.waitForTimeout(300);
  }
}
/** SVG fill, then the street map's fill when opened and after its Fit button. */
async function fillBoth(p) {
  await p.waitForTimeout(600);
  const svg = await mapFill(p);
  const box = await svgShapeBox(p);
  await streetReady(p);
  const opened = await streetFill(p, box);
  await press(p, '.mapbox button[aria-label^="Show all of"]');
  await p.waitForTimeout(900);
  const fitted = await streetFill(p, box);
  await press(p, "button[data-street]");
  await p.waitForTimeout(400);
  const ok =
    svg >= 0.94 && [opened, fitted].every((f) => f.fill >= 0.94 && f.inside);
  const txt = `svg ${svg.toFixed(3)}, street ${opened.fill.toFixed(3)} / fit ${fitted.fill.toFixed(3)}${opened.inside && fitted.inside ? "" : " CUT"}`;
  return { ok, txt };
}
/** The 48 states (lib/map/map-view.ts US_BOX). */
const US_BOX = [-124.75, 24.5, -66.9, 49.4];

// ZIP map US view fills the map (≥ 88 % of its width or height) at every
// size, panels open / closed, and again after the window is resized.
const usFill = (p) =>
  p.evaluate(() => {
    const m = document.querySelector(".zmap").getBoundingClientRect();
    const boxes = [...document.querySelectorAll(".zmap path.ol")]
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width < m.width * 0.6 && r.left > m.left - 50);
    const l = Math.min(...boxes.map((r) => r.left));
    const r = Math.max(...boxes.map((b) => b.right));
    const t = Math.min(...boxes.map((b) => b.top));
    const bt = Math.max(...boxes.map((b) => b.bottom));
    return Math.max((r - l) / m.width, (bt - t) / m.height);
  });
for (const [w, h] of FIT_SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  await p.goto(BASE + "zip-code-map/");
  await p.waitForSelector(".zmap path.ol");
  await p.waitForTimeout(1200);
  const open = await usFill(p);
  if (w === 1920) await p.screenshot({ path: "fit-zipmap-us-1920x920.png" });
  await press(p, ".split-hide-left");
  await press(p, ".split-hide-right");
  await gridSettled(p);
  await p.waitForTimeout(600);
  const closed = await usFill(p);
  await press(p, ".split-left .split-show");
  await press(p, ".split-right .split-show");
  await gridSettled(p);
  await p.setViewportSize({ width: w, height: h + 250 });
  await p.waitForTimeout(1200);
  const resized = await usFill(p);
  // Street map: same US view when opened (shared camera) and after Fit.
  await streetReady(p);
  const stOpen = await streetFill(p, US_BOX);
  await press(p, '.mapbox button[aria-label="Show the whole area"]');
  await p.waitForTimeout(900);
  const stFit = await streetFill(p, US_BOX);
  check(
    `${w}×${h} ZIP map street: US view fills ≥ 88 % (opened / Fit)`,
    [stOpen, stFit].every((f) => f.fill >= 0.88 && f.inside),
    JSON.stringify({ stOpen, stFit }),
  );
  check(
    `${w}×${h} ZIP map: US view fills the map (open / closed / after resize)`,
    open >= 0.88 && closed >= 0.88 && resized >= 0.88,
    [open, closed, resized].map((f) => f.toFixed(2)).join(" / "),
  );
  await ctx.close();
}

// State / city pages: the page's ZIP shapes fill the map (≥ 94 % of its
// width or height, nothing cut) at every size – panels open, panels closed and
// full screen – on BOTH maps: the street map opens at the SVG map's camera and
// its Fit button uses the same fit rule (lib/map/map-view.ts fitCamera).
for (const [w, h] of FIT_SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  for (const path of ["zip-codes/tx/", "zip-codes/tx/houston/"]) {
    await p.goto(BASE + path);
    await toToolCenter(p);
    await p.waitForSelector(".zmap path.zp.on", { timeout: 30000 });
    await p.waitForTimeout(1500);
    const open = await fillBoth(p);
    await press(p, ".split-hide-left");
    await press(p, ".split-hide-right");
    await gridSettled(p);
    const closed = await fillBoth(p);
    await press(p, ".split-left .split-show");
    await press(p, ".split-right .split-show");
    await gridSettled(p);
    await p.getByRole("button", { name: "Full screen" }).click();
    await p.waitForFunction(() => !!document.fullscreenElement);
    await p.waitForTimeout(700);
    const full = await fillBoth(p);
    await p.getByRole("button", { name: "Exit full screen" }).click();
    await p.waitForFunction(() => !document.fullscreenElement);
    check(
      `${w}×${h} ${path}: fills both maps ≥ 94 % (open / closed / full screen)`,
      open.ok && closed.ok && full.ok,
      [open.txt, closed.txt, full.txt].join(" | "),
    );
  }
  await ctx.close();
}

await b.close();
console.log(`
${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
