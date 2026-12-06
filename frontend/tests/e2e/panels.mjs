// Collapsible panels: hide/show each side, map wider + refit, remembered after reload,
// focus moves to the partner button, phones unchanged. Plus street map in dark mode.
import { chromium } from "playwright-core";
import {
  ALLOWED_SCROLL,
  fitProblems,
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

async function settled(p) {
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
const mapWidth = (p) =>
  p.locator(".mapbox").evaluate((e) => e.getBoundingClientRect().width);
const toolEdges = (p) =>
  p.locator("#tool").evaluate((e) => {
    const r = e.getBoundingClientRect();
    return [r.left, r.right];
  });

for (const w of [1280, 1100]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  await p.locator("#tool").scrollIntoViewIfNeeded();
  const edges0 = await toolEdges(p);
  const w0 = await mapWidth(p);
  if (w === 1280) await p.screenshot({ path: "panels-1280-open.png" });

  const hideLeft = p.getByRole("button", { name: "Hide controls" });
  check(
    `${w}: hide button has aria-expanded=true + aria-controls`,
    (await hideLeft.getAttribute("aria-expanded")) === "true" &&
      (await hideLeft.getAttribute("aria-controls")) === "tool-left",
  );
  await hideLeft.click();
  await p.waitForSelector('#tool[data-left="closed"]');
  await settled(p);
  const w1 = await mapWidth(p);
  const showLeft = p.getByRole("button", { name: "Show controls" });
  const focusOk = await showLeft.evaluate((e) => e === document.activeElement);
  check(
    `${w}: hide controls → map wider, focus on "Show controls"`,
    w1 > w0 + 200 && focusOk && (await p.locator("#tool-left").isHidden()),
    `${w0} → ${w1}, focus ${focusOk}`,
  );
  // Refit: the outer ring lies inside the map and fills its limiting side (fit padding ~6%).
  await p.waitForFunction(
    () => new Promise((r) => setTimeout(() => r(true), 500)),
  );
  const fitInfo = await p.evaluate(() => {
    const svg = document.querySelector(".zmap").getBoundingClientRect();
    const rings = [...document.querySelectorAll(".zmap circle.ring")].map((c) =>
      c.getBoundingClientRect(),
    );
    const o = rings.sort((a, b) => b.width - a.width)[0];
    const inside =
      o.left >= svg.left - 1 &&
      o.right <= svg.right + 1 &&
      o.top >= svg.top - 1 &&
      o.bottom <= svg.bottom + 1;
    const fill = Math.max(o.width / svg.width, o.height / svg.height);
    return { inside, fill: Math.round(fill * 100) / 100 };
  });
  check(
    `${w}: map refits to the new box (outer ring inside, fills it)`,
    fitInfo.inside && fitInfo.fill > 0.8,
    JSON.stringify(fitInfo),
  );
  if (w === 1280) await p.screenshot({ path: "panels-1280-left-closed.png" });

  await p.getByRole("button", { name: "Hide results" }).click();
  await p.waitForSelector('#tool[data-right="closed"]');
  await settled(p);
  const w2 = await mapWidth(p);
  const strip = (
    await p.getByRole("button", { name: /Show results/ }).textContent()
  ).trim();
  check(
    `${w}: hide results → ${w === 1280 ? "map wider" : "results bar"}, strip shows count`,
    (w === 1280 ? w2 > w1 + 200 : true) && /^[\d,]+ ZIPs$/.test(strip),
    `${w1} → ${w2}, strip "${strip}"`,
  );
  if (w === 1280) await p.screenshot({ path: "panels-1280-both-closed.png" });
  check(
    `${w}: tool box keeps its outer edges`,
    JSON.stringify(await toolEdges(p)) === JSON.stringify(edges0),
  );

  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]', {
    state: "attached",
  });
  await p.waitForSelector('#tool[data-left="closed"][data-right="closed"]');
  check(`${w}: state remembered after reload`, true);

  await p.getByRole("button", { name: "Show controls" }).click();
  await p.getByRole("button", { name: /Show results/ }).click();
  await p.waitForSelector('#tool[data-left="open"][data-right="open"]');
  await settled(p);
  const focusBack = await p
    .getByRole("button", { name: "Hide results" })
    .evaluate((e) => e === document.activeElement);
  check(
    `${w}: show again → original width, focus on "Hide results"`,
    Math.abs((await mapWidth(p)) - w0) < 2 && focusBack,
    String(await mapWidth(p)),
  );
  check(`${w}: no page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}

// Phones: no collapse buttons, a saved "closed" state is ignored.
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.evaluate(() =>
    localStorage.setItem(
      "az-panels-tool",
      JSON.stringify({ left: false, right: false }),
    ),
  );
  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]');
  const hideVisible = await p
    .locator(".split-hide")
    .evaluateAll((els) =>
      els.some((e) => getComputedStyle(e).display !== "none"),
    );
  check(
    "390: no collapse buttons, panels stay open",
    !hideVisible &&
      (await p.locator("#tool-left").isVisible()) &&
      (await p.locator("#tool-right").isVisible()),
  );
  await ctx.close();
}

// Reduced motion: no grid transition.
{
  const p = await b.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  const t = await p
    .locator("#tool")
    .evaluate((e) => getComputedStyle(e).transitionDuration);
  check("reduced motion: no panel animation", parseFloat(t) < 0.001, t);
  await p.close();
}

// Street map in dark mode, and switching theme while it is open.
{
  const p = await b.newPage({
    viewport: { width: 1280, height: 900 },
    colorScheme: "dark",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.locator(".mapbox").scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500); // tiles (screenshot only)
  await p.screenshot({
    path: "street-dark.png",
    clip: await p.locator(".mapbox").boundingBox(),
  });
  await p
    .getByRole("button", { name: /theme|dark|light/i })
    .first()
    .click();
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  check(
    "street map: dark mode + theme switch keeps overlay",
    errors.length === 0,
    errors.join(" | "),
  );
  await p.close();
}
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
];
/** Panels closed + full screen are checked on these (one per tool). */
const FIT_MAIN = ["radius", "ZIP map details", "distance", "county 77447"];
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
async function panelsAndFullScreen(p, w, h, name, want, st) {
  // Panels closed: same size, same page position, still nothing cut.
  await p.click(".split-hide-left");
  await p.click(".split-hide-right");
  await settled(p);
  const closed = await toolState(p);
  const closedProbs = await p.evaluate(fitProblems, ALLOWED_SCROLL);
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await settled(p);
  check(
    `${w}×${h} ${name}: panels closed keep size + page, nothing cut`,
    Math.abs(closed.h - want) <= 1 &&
      Math.abs(closed.y - st.y) < 2 &&
      closedProbs.length === 0,
    JSON.stringify({ closed, closedProbs }),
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
  await settled(p);
  await p.waitForTimeout(600);
  const closed = await usFill(p);
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await settled(p);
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

await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
