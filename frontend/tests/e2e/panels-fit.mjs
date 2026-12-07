// Smart tool height (SR 2026-12-06): tool size at real browser areas, every
// control visible, compact steps only by need, "?" tips next to their
// labels, US view of the ZIP map. Split from panels.mjs (same checks).
import { chromium } from "playwright-core";
import {
  ALLOWED_SCROLL,
  fitProblems,
  gridSettled,
  hiddenWithRoom,
  ROOM_ARGS,
  loneTips,
  smallText,
} from "./fit-check.mjs";

const BASE = "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();

// Smart tool height (SR 2026-12-06), ≥1024 px: tool = clamp(560, screen −
// gap, 860), gap = clamp(24, 4% of the screen, 40). Real browser areas (not
// full screen sizes). Every control fully visible inside the tool without
// scrolling (only result lists / tables may scroll); panels open / closed
// and full screen keep the size and the page; the header never covers it.
const FIT_SIZES = [
  [1280, 570, "light"],
  [1366, 620, "dark"],
  [1536, 710, "light"],
  [1920, 920, "dark"],
  [1024, 700, "dark"],
  [1180, 750, "light"],
];
const FIT_STATES = [
  ["radius", "", []],
  [
    "radius 3 rings + 3 centers",
    "",
    ["text=3 rings", "text=Add another center", "text=Add another center"],
  ],
  ["ZIP map details", "zip-code-map/#zip=77002", []],
  ["ZIP map split ZIP", "zip-code-map/#zip=77447", []],
  ["ZIP map list", "zip-code-map/#zip=77002", ["#side-tab-list"]],
  ["distance", "zip-code-distance/", []],
  ["distance bulk", "zip-code-distance/#bulk", []],
  ["county 77447", "county-by-zip-code/?zip=77447", []],
  ["county other ZIPs", "county-by-zip-code/?zip=77447", ["#cside-tab-zips"]],
  ["county bulk", "county-by-zip-code/#bulk", []],
  ["state TX", "zip-codes/tx/", []],
  ["city Houston", "zip-codes/tx/houston/", []],
  ["city Houston details", "zip-codes/tx/houston/#zip=77083", []],
  ["city NYC borough", "zip-codes/ny/new-york/#c=36061", []],
];
/** Panels closed + full screen are checked on these (one per tool). */
const FIT_MAIN = [
  "radius",
  "ZIP map details",
  "distance",
  "county 77447",
  "city Houston",
];
const wantH = (h) =>
  Math.round(
    Math.min(860, Math.max(560, h - Math.min(40, Math.max(24, h * 0.04)))),
  );
/** Scroll the tool to the middle of the screen (like the jump links), wait for the header. */
async function toToolCenter(p) {
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const t = document.querySelector("[data-tool]").getBoundingClientRect();
    scrollTo(0, t.top + scrollY - Math.max(0, (innerHeight - t.height) / 2));
  });
  await p.waitForTimeout(350);
}
const toolState = (p) =>
  p.evaluate(() => {
    const t = document.querySelector("[data-tool]").getBoundingClientRect();
    const hdr = document.querySelector(".hdr");
    const hr = hdr.getBoundingClientRect();
    return {
      h: Math.round(t.height),
      top: Math.round(t.top),
      bottom: Math.round(t.bottom),
      y: scrollY,
      // Hidden (moved up) or above the tool.
      headerClear: hdr.hasAttribute("data-hidden") || hr.bottom <= t.top + 1,
    };
  });
/** Click without Playwright's scroll-into-view (the page must stay put). */
const press = (p, sel) => p.$eval(sel, (b) => b.click());
async function panelsAndFullScreen(p, w, h, name, want, st) {
  // Panels closed: same size, same page position, still nothing cut.
  // DOM clicks: Playwright's click may scroll the page first (a moving
  // button on a busy PC) – that would be the test moving the page, not the app.
  await press(p, ".split-hide-left");
  await press(p, ".split-hide-right");
  await gridSettled(p);
  const closed = await toolState(p);
  const closedProbs = await p.evaluate(fitProblems, ALLOWED_SCROLL);
  await press(p, ".split-left .split-show");
  await press(p, ".split-right .split-show");
  await gridSettled(p);
  check(
    `${w}×${h} ${name}: panels closed keep size + page, nothing cut`,
    Math.abs(closed.h - want) <= 1 &&
      Math.abs(closed.y - st.y) < 2 &&
      closedProbs.length === 0,
    JSON.stringify({ before: st, closed, closedProbs }),
  );
  // Full screen map: fills the screen, the tool is back to its size after.
  await p.getByRole("button", { name: "Full screen" }).click();
  await p.waitForFunction(() => !!document.fullscreenElement);
  const fs = await p.evaluate(
    () => document.fullscreenElement.getBoundingClientRect().height,
  );
  await p.getByRole("button", { name: "Exit full screen" }).click();
  await p.waitForFunction(() => !document.fullscreenElement);
  await p.waitForTimeout(300);
  const after = await toolState(p);
  check(
    `${w}×${h} ${name}: full screen map fills the screen, tool size back after`,
    Math.abs(fs - h) <= 1 && Math.abs(after.h - want) <= 1,
    `${fs} / ${after.h}`,
  );
}
for (const [w, h, scheme] of FIT_SIZES) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    colorScheme: scheme,
  });
  const p = await ctx.newPage();
  const want = wantH(h);
  for (const [name, path, clicks] of FIT_STATES) {
    await p.goto(BASE + path);
    await p.waitForSelector("[data-tool] .mapbox");
    await p.waitForTimeout(800);
    for (const c of clicks) await p.click(c);
    await toToolCenter(p);
    const st = await toolState(p);
    const probs = [
      ...(await p.evaluate(fitProblems, ALLOWED_SCROLL)),
      ...(await p.evaluate(smallText)),
      ...(await p.evaluate(hiddenWithRoom, ROOM_ARGS)),
      ...(await p.evaluate(loneTips)),
    ];
    check(
      `${w}×${h} ${scheme} ${name}: tool ${want}px on screen, every control visible, text ≥ 12 px, nothing hidden while room is left, every "?" next to its label, header clear`,
      Math.abs(st.h - want) <= 1 &&
        st.top >= -1 &&
        st.bottom <= h + 1 &&
        st.headerClear &&
        probs.length === 0,
      JSON.stringify({ ...st, probs: probs.slice(0, 3) }),
    );
    if (!FIT_MAIN.includes(name)) continue;
    await p.screenshot({
      path: `fit-${w}x${h}-${name.replace(/\W+/g, "-")}.png`,
    });
    await panelsAndFullScreen(p, w, h, name, want, st);
  }
  await ctx.close();
}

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
  await p.click(".split-hide-left");
  await p.click(".split-hide-right");
  await gridSettled(p);
  await p.waitForTimeout(600);
  const closed = await usFill(p);
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await gridSettled(p);
  await p.setViewportSize({ width: w, height: h + 250 });
  await p.waitForTimeout(1200);
  const resized = await usFill(p);
  check(
    `${w}×${h} ZIP map: US view fills the map (open / closed / after resize)`,
    open >= 0.88 && closed >= 0.88 && resized >= 0.88,
    [open, closed, resized].map((f) => f.toFixed(2)).join(" / "),
  );
  await ctx.close();
}

// State / city pages: the page's ZIP shapes fill the map (≥ 88 % of its
// width or height) at every size, panels open and closed.
const pageFill = (p) =>
  p.evaluate(() => {
    const m = document.querySelector(".zmap").getBoundingClientRect();
    const r = [...document.querySelectorAll(".zmap path.zp.on")].map((e) =>
      e.getBoundingClientRect(),
    );
    const w =
      Math.max(...r.map((b) => b.right)) - Math.min(...r.map((b) => b.left));
    const h =
      Math.max(...r.map((b) => b.bottom)) - Math.min(...r.map((b) => b.top));
    return Math.max(w / m.width, h / m.height);
  });
for (const [w, h] of FIT_SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  for (const path of ["zip-codes/tx/", "zip-codes/tx/houston/"]) {
    await p.goto(BASE + path);
    await toToolCenter(p);
    await p.waitForSelector(".zmap path.zp.on", { timeout: 30000 });
    await p.waitForTimeout(1500);
    const open = await pageFill(p);
    await p.click(".split-hide-left");
    await p.click(".split-hide-right");
    await gridSettled(p);
    await p.waitForTimeout(600);
    const closed = await pageFill(p);
    check(
      `${w}×${h} ${path}: page fills the map (open / closed)`,
      open >= 0.88 && closed >= 0.88,
      `${open.toFixed(2)} / ${closed.toFixed(2)}`,
    );
    await p.click(".split-left .split-show");
    await p.click(".split-right .split-show");
    await gridSettled(p);
  }
  await ctx.close();
}

// "?" tips (compact mode): helper text hidden, the tip opens it; normal
// screens show the text and no "?".
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 570 } });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.waitForSelector("[data-tool] .mapbox");
  await toToolCenter(p);
  const hintHidden = await p.$eval(
    ".center-list ~ .hint",
    (e) => !e.offsetHeight,
  );
  await p.click('button.help-q[aria-label="About the center point"]');
  const tip = await p.textContent(".help-pop:popover-open");
  const inScreen = await p.$eval(".help-pop:popover-open", (e) => {
    const r = e.getBoundingClientRect();
    return (
      r.left >= 0 &&
      r.right <= innerWidth &&
      r.top >= 0 &&
      r.bottom <= innerHeight
    );
  });
  await p.keyboard.press("Escape");
  const closed = !(await p.$(".help-pop:popover-open"));
  check(
    'compact: helper text moves into a "?" tip that opens on screen and closes with Esc',
    hintHidden && /Type a ZIP/.test(tip ?? "") && inScreen && closed,
    tip ?? "",
  );
  await p.setViewportSize({ width: 1920, height: 920 });
  await p.waitForTimeout(200);
  check(
    'normal height: helper text shown, no "?"',
    (await p.$eval(".center-list ~ .hint", (e) => e.offsetHeight > 0)) &&
      (await p.$$eval(".panel .help-q", (els) =>
        els.every((e) => !e.offsetWidth),
      )),
  );
  await ctx.close();
}

// Close and reopen each side panel at 1440×900: the panel comes back with the
// same steps it had (no compact steps left over from the narrow moment).
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  for (const [name, path] of FIT_STATES.filter(([n]) => FIT_MAIN.includes(n))) {
    await p.goto(BASE + path);
    await p.waitForSelector("[data-tool] .mapbox");
    await p.waitForTimeout(1000);
    const steps = () =>
      p.$$eval("[data-tool] .split-body", (els) =>
        els.map((e) => e.dataset.fit ?? "-").join(" | "),
      );
    const before = await steps();
    for (const side of ["left", "right"]) {
      await p.click(`.split-hide-${side}`);
      await gridSettled(p);
      await p.click(`.split-${side} .split-show`);
      await gridSettled(p);
      await p.waitForTimeout(400);
    }
    const after = await steps();
    check(
      `1440×900 ${name}: panels closed + reopened keep their steps`,
      after === before,
      `${before} → ${after}`,
    );
  }
  await ctx.close();
}

// Units are part of the stats value: always visible, also on short screens.
{
  const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
  const p = await ctx.newPage();
  const unitOf = (stat) =>
    p.$eval(`[data-stat="${stat}"] .unit`, (e) =>
      e.offsetWidth > 0 ? e.textContent : "",
    );
  await p.goto(BASE + "zip-code-map/#zip=77002");
  await p.waitForSelector(".zcard");
  const land = await unitOf("Land area");
  await p.goto(BASE + "zip-code-distance/");
  await p.waitForSelector('.disttool .resultbox[data-status="ready"]');
  const mi = await unitOf("Miles");
  const km = await unitOf("Kilometers");
  check(
    "1366×620 stats units visible: sq mi, mi, km",
    land === "sq mi" && mi === "mi" && km === "km",
    [land, mi, km].join(" / "),
  );
  await ctx.close();
}

// A PO Box ZIP keeps its "PO Box / unique" label on the county page at every size.
for (const [w, h] of FIT_SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  await p.goto(BASE + "county-by-zip-code/?zip=77001");
  await p.waitForSelector('.countybox[data-status="ready"]');
  await p.waitForTimeout(600);
  const shown = await p.$$eval(".countybox .ends span", (els) =>
    els.some(
      (e) => e.offsetHeight > 0 && /PO Box \/ unique/.test(e.textContent),
    ),
  );
  check(`${w}×${h} county PO Box ZIP: "PO Box / unique" label shown`, shown);
  await ctx.close();
}

await b.close();
console.log(`
${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
