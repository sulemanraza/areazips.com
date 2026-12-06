// Collapsible panels: hide/show each side, map wider + refit, remembered after reload,
// focus moves to the partner button, phones unchanged. Plus street map in dark mode.
import { chromium } from "playwright-core";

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
// Tool height fits the screen (SR 2026-12-06): 100svh − header (68) − 16,
// at least 600 px, at most the tool's own height. Panels open / closed and
// full screen never change it or move the page; nothing sticks out.
const FIT_TOOLS = [
  ["", 885],
  ["zip-code-map/#zip=77002", 856],
  ["zip-code-distance/", 760],
  ["county-by-zip-code/?zip=77447", 920],
];
const fitBox = (p) =>
  p.evaluate(() => {
    const tool = document.querySelector("[data-tool]");
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, tool.getBoundingClientRect().top + scrollY - 70);
    const t = tool.getBoundingClientRect();
    const inside = [".mapbox", ".split-left", ".split-right", ".split-top"]
      .map((s) => tool.querySelector(s)?.getBoundingClientRect())
      .every((r) => !r || (r.bottom <= t.bottom + 1 && r.top >= t.top - 1));
    return { h: Math.round(t.height), bottom: t.bottom, inside, y: scrollY };
  });
for (const [w, h] of [
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  for (const [path, max] of FIT_TOOLS) {
    await p.goto(BASE + path);
    await p.waitForSelector("[data-tool] .mapbox");
    await p.waitForTimeout(800);
    const want = Math.min(max, Math.max(600, h - 68 - 16));
    const open = await fitBox(p);
    await p.click(".split-hide-left");
    await p.click(".split-hide-right");
    await settled(p);
    const yClosed = await p.evaluate(() => scrollY); // before fitBox scrolls
    const closed = await fitBox(p);
    await p.click(".split-left .split-show");
    await p.click(".split-right .split-show");
    await settled(p);
    check(
      `${w}×${h} ${path || "home"}: tool ${want}px, fits the screen, nothing sticks out, panels keep size + page`,
      Math.abs(open.h - want) <= 1 &&
        Math.abs(closed.h - want) <= 1 &&
        open.bottom <= h + 1 &&
        open.inside &&
        closed.inside &&
        Math.abs(yClosed - open.y) < 2,
      JSON.stringify({ open, closed, want }),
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
    const after = await fitBox(p);
    check(
      `${w}×${h} ${path || "home"}: full screen map fills the screen, tool size back after`,
      Math.abs(fs - h) <= 1 && Math.abs(after.h - want) <= 1,
      `${fs} / ${after.h}`,
    );
    if (path === "county-by-zip-code/?zip=77447" && w === 1366)
      await p.screenshot({ path: "fit-county-1366x768.png" });
    if (path === "" && w === 1440)
      await p.screenshot({ path: "fit-radius-1440x900.png" });
  }
  await ctx.close();
}

await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
