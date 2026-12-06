// SR decisions 2026-12-05: shared camera when switching maps, PNG = area on screen,
// location failure with closed controls, no detail shapes without base shapes (both maps).
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const BASE = "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();

async function open(hash = "#c=77002&r=5,10&u=mi&m=center", opts = {}) {
  const ctx = await b.newContext({
    viewport: { width: 1280, height: 900 },
    ...opts,
  });
  const p = await ctx.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  await p.goto(BASE + hash);
  await p.evaluate(() => localStorage.removeItem("az-panels-tool"));
  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]');
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(
      0,
      document.querySelector(".split").getBoundingClientRect().top +
        scrollY -
        20,
    );
  });
  return { ctx, p };
}
// Camera of a map from its test hooks: zoom + bbox center.
const cam = (p, sel) =>
  p.evaluate((s) => {
    const el = document.querySelector(s);
    const [w, so, e, n] = el.dataset.bbox.split(",").map(Number);
    return {
      zoom: Number(el.dataset.zoom),
      lng: (w + e) / 2,
      lat: (so + n) / 2,
    };
  }, sel);
const same = (a, c, zt = 0.05, dt = 0.01) =>
  Math.abs(a.zoom - c.zoom) < zt &&
  Math.abs(a.lng - c.lng) < dt &&
  Math.abs(a.lat - c.lat) < dt;
const fmt = (c) =>
  `z${c.zoom.toFixed(2)} ${c.lat.toFixed(4)},${c.lng.toFixed(4)}`;
// Wait until a map's camera hook stops changing (animation / moveend done).
const settle = (p, sel) =>
  p.waitForFunction(
    (s) =>
      new Promise((r) => {
        const el = document.querySelector(s);
        const get = () => `${el.dataset.zoom}|${el.dataset.bbox}`;
        let last = get(),
          n = 0;
        const t = () => {
          const v = get();
          n = v === last ? n + 1 : 0;
          last = v;
          if (n >= 10) r(true);
          else requestAnimationFrame(t);
        };
        requestAnimationFrame(t);
      }),
    sel,
    { timeout: 10000 },
  );
const drag = async (p, dx, dy) => {
  const r = await p.locator(".mapbox").boundingBox();
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 });
  await p.mouse.move(x + dx, y + dy, { steps: 5 });
  await p.mouse.up();
};
const streetOn = async (p) => {
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.waitForSelector(".street-map[data-bbox]");
  await settle(p, ".street-map");
};

// 1. Switching SVG ⇄ street keeps center and zoom (no reset to the home fit).
{
  const { ctx, p } = await open();
  await settle(p, ".zmap");
  const home = await cam(p, ".zmap");
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".zmap");
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".zmap");
  await drag(p, 120, -80);
  await settle(p, ".zmap");
  const svg1 = await cam(p, ".zmap");
  await streetOn(p);
  const st1 = await cam(p, ".street-map");
  check(
    "SVG → street: same center + zoom",
    same(svg1, st1) && !same(svg1, home),
    `svg ${fmt(svg1)} / street ${fmt(st1)} / home ${fmt(home)}`,
  );
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".street-map");
  await drag(p, -150, 60);
  await settle(p, ".street-map");
  const st2 = await cam(p, ".street-map");
  await p.click("button[data-street]");
  await p.waitForSelector(".street-map", { state: "detached" });
  await p.waitForTimeout(700); // the old refit (400 ms) would have reset it
  const svg2 = await cam(p, ".zmap");
  check(
    "street → SVG: same center + zoom, no reset",
    same(st2, svg2) && !same(svg2, home),
    `street ${fmt(st2)} / svg ${fmt(svg2)}`,
  );
  check("1: no page errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// 2. Map PNG with the street map on shows the area on screen.
{
  const { ctx, p } = await open();
  await streetOn(p);
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".street-map");
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".street-map");
  await drag(p, 100, 100);
  await settle(p, ".street-map");
  const st = await cam(p, ".street-map");
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p
      .click('[data-export="png"]')
      .then(() => p.click(".png-pop:popover-open [data-png-download]")),
  ]);
  const buf = await readFile(await dl.path());
  const svg = await cam(p, ".zmap");
  check(
    "PNG (street on): SVG picture at the street camera",
    same(st, svg),
    `street ${fmt(st)} / svg ${fmt(svg)}`,
  );
  check(
    "PNG (street on): real image, 2× the map width",
    buf.subarray(1, 4).toString() === "PNG" &&
      buf.readUInt32BE(16) ===
        Math.min(
          2400,
          Math.round(
            2 *
              (await p.evaluate(
                () =>
                  document.querySelector(".zmap").getBoundingClientRect().width,
              )),
          ),
        ),
  );
  await ctx.close();
}
// PNG with the SVG map: unchanged view.
{
  const { ctx, p } = await open();
  await p.getByRole("button", { name: "Zoom in" }).click();
  await settle(p, ".zmap");
  const before = await cam(p, ".zmap");
  await Promise.all([
    p.waitForEvent("download"),
    p
      .click('[data-export="png"]')
      .then(() => p.click(".png-pop:popover-open [data-png-download]")),
  ]);
  check("PNG (SVG map): view unchanged", same(before, await cam(p, ".zmap")));
  await ctx.close();
}

// 3. Location fails while the controls panel is closed → panel opens, field focused, page does not move.
for (const via of ["hero", "results"]) {
  const { ctx, p } = await open(undefined, { permissions: [] });
  await p.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) =>
      setTimeout(
        () => fail({ code: 1, message: "User denied Geolocation" }),
        10,
      );
  });
  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]');
  await p
    .getByRole("button", { name: "Hide controls" })
    .evaluate((e) => e.click());
  await p.waitForSelector('#tool[data-left="closed"]');
  if (via === "hero")
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await p.waitForTimeout(300);
  const y0 = await p.evaluate(() => scrollY);
  const btn =
    via === "hero"
      ? p.locator(".hero [data-near-me]")
      : p.locator("[data-near-me]").last();
  await btn.evaluate((e) => e.click());
  await p.waitForFunction(() =>
    document.querySelector(".toast")?.textContent.includes("Location is off"),
  );
  await p.waitForTimeout(300);
  const st = await p.evaluate(() => ({
    open: document.querySelector("#tool").dataset.left,
    focused: document.activeElement?.matches(".panel input.input"),
    y: scrollY,
  }));
  check(
    `3 (${via} button): controls open + center field focused + toast, page still (±2px)`,
    st.open === "open" && st.focused && Math.abs(st.y - y0) <= 2,
    JSON.stringify({ ...st, y0 }),
  );
  await ctx.close();
}

// 4. No base shapes (5 states in the search) → no detailed shapes on either map.
{
  const { ctx, p } = await open("#c=25425&r=50&u=mi&m=center");
  const detailReqs = [];
  p.on("request", (r) => {
    if (/shapes-detail\/\d{3}\.json/.test(r.url())) detailReqs.push(r.url());
  });
  const basePaths = await p.locator(".zmap path.zp").count();
  for (
    let i = 0;
    i < 12 && Number(await p.getAttribute(".zmap", "data-zoom")) < 11.3;
    i++
  ) {
    await p.getByRole("button", { name: "Zoom in" }).click();
    await settle(p, ".zmap");
  }
  const zSvg = Number(await p.getAttribute(".zmap", "data-zoom"));
  await p.waitForTimeout(1500);
  const svgDetail = await p.getAttribute(".zmap", "data-detail");
  await streetOn(p);
  const zSt = Number(await p.getAttribute(".street-map", "data-zoom"));
  await p.waitForTimeout(2000);
  const stDetail = await p.getAttribute(".street-map", "data-detail");
  check(
    "4: search without base shapes (no ZIP shapes drawn)",
    basePaths === 0,
    `${basePaths} shapes`,
  );
  check(
    "4: zoomed past 11 on both maps, no detail files on either",
    zSvg >= 11 &&
      zSt >= 11 &&
      svgDetail === "0" &&
      stDetail === "0" &&
      detailReqs.length === 0,
    `svg z${zSvg} d${svgDetail}, street z${zSt} d${stDetail}, requests ${detailReqs.length}`,
  );
  check("4: no page errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
