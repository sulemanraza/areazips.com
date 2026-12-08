// Shared helpers for the tool-page suites (distance.mjs, county.mjs). Not a suite itself.
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../package.json", import.meta.url));
export const { unzipSync, strFromU8 } = require("fflate");

export const BASE = process.env.BASE ?? "http://localhost:4173/";
let fails = 0;
/** Print one PASS / FAIL line (run-all.mjs counts them). */
export const check = (name, ok, info = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
export const failCount = () => fails;

export const browser = await chromium.launch();

/** New page with error + request logs and clipboard access. */
export async function open(opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
    ...opts,
  });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: BASE,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.errors = [];
  p.requests = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  p.on("request", (r) => p.requests.push(r.url()));
  return { ctx, p };
}

/** Scroll so the tool box is at the top (no smooth scrolling). */
export const toTool = (p) =>
  p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(
      0,
      document.querySelector("[data-tool]").getBoundingClientRect().top +
        scrollY -
        70,
    );
  });

/**
 * Equal reads in a row (300 ms apart) before a map counts as still: 600 ms,
 * longer than the refit after a layout change (whenSizeSettles waits up to
 * 400 ms), so a test never reads the camera between a resize and its refit.
 */
export const SETTLED_READS = 2;

/**
 * Wait until a map's camera (visible box, zoom, size) and the page scroll have
 * not changed for 600 ms. The SVG map moves frame by frame with no "idle"
 * event, so this is how a test knows a fit / zoom animation has ended.
 */
export async function settled(p, sel) {
  let last = "";
  let same = 0;
  for (let i = 0; i < 40; i++) {
    const now = await p.evaluate((s) => {
      const e = document.querySelector(s);
      const r = e.getBoundingClientRect();
      return `${e.dataset.bbox}|${e.dataset.zoom}|${r.width}x${r.height}|${scrollY}`;
    }, sel);
    same = now === last ? same + 1 : 0;
    if (same >= SETTLED_READS) return;
    last = now;
    await p.waitForTimeout(300);
  }
}

/** Visible box [w, s, e, n] of a map element. */
export const bboxOf = async (p, sel) =>
  (await p.getAttribute(sel, "data-bbox")).split(",").map(Number);

/** Screen point of a lng/lat inside a map element. */
export async function screenOf(p, sel, [lng, lat]) {
  await settled(p, sel);
  const box = await (await p.$(sel)).boundingBox();
  const [w, s, e, n] = await bboxOf(p, sel);
  const mercY = (d) => Math.log(Math.tan(Math.PI / 4 + (d * Math.PI) / 360));
  const fy = sel.includes("street")
    ? (mercY(n) - mercY(lat)) / (mercY(n) - mercY(s))
    : (n - lat) / (n - s);
  return [box.x + ((lng - w) / (e - w)) * box.width, box.y + fy * box.height];
}

/** Click an export button of `scope` and return the file (name + bytes). */
export async function download(p, scope, kind) {
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p
      .click(`${scope} [data-export="${kind}"]`)
      .then(
        () =>
          kind === "png" &&
          p.click(".png-pop:popover-open [data-png-download]"),
      ),
  ]);
  await p.waitForSelector(
    `${scope} .exports-box[data-status="done"][data-kind="${kind}"]`,
  );
  return { name: dl.suggestedFilename(), buf: await readFile(await dl.path()) };
}

/** Cell types of one Excel column ("s" = text) from the first sheet. */
export function excelColumnTypes(buf, col) {
  const files = unzipSync(new Uint8Array(buf));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  return {
    types: [
      ...sheet.matchAll(new RegExp(`<c r="${col}(\\d+)"[^>]*t="(\\w+)"`, "g")),
    ].map((m) => m[2]),
    about: !!files["xl/worksheets/sheet2.xml"],
    strings: strFromU8(files["xl/sharedStrings.xml"] ?? new Uint8Array()),
  };
}

/** ZIP → [lng, lat] of one state, from the site's own data. */
export async function zipPoints(st) {
  const d = await (await fetch(`${BASE}data/us/zips/${st}.json`)).json();
  const F = (n) => d.fields.indexOf(n);
  return new Map(
    d.rows.map((r) => [String(r[F("zip")]), [r[F("lng")], r[F("lat")]]]),
  );
}

/** Press a map button by its label with a real mouse click. */
export async function press(p, label) {
  const box = await p.locator(`button[aria-label="${label}"]`).boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Open the street map and wait for it. */
export async function streetOn(p) {
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.waitForSelector(".street-map[data-zoom]");
}

/** Zoom difference allowed when the street map takes over the SVG map's camera. */
export const CAMERA_ZOOM_TOLERANCE = 0.05;

/**
 * Open the street map from the SVG map and check it starts at the same zoom.
 * Both zooms are read only when the map is idle: the SVG map after its last
 * animation frame, the street map after MapLibre's moveend (data-zoom).
 */
export async function checkSameCamera(p) {
  await settled(p, ".zmap");
  const svgZoom = Number(await p.getAttribute(".zmap", "data-zoom"));
  await streetOn(p);
  await settled(p, ".street-map");
  const stZoom = Number(await p.getAttribute(".street-map", "data-zoom"));
  check(
    "street map opens at the same camera",
    Math.abs(stZoom - svgZoom) <= CAMERA_ZOOM_TOLERANCE,
    `${svgZoom} → ${stZoom}`,
  );
}

/** Hide both panels, check the map widens and the page stays, reopen. */
export async function checkPanels(p, toolSel) {
  check(
    "tool box carries data-tool",
    (await p.locator(`section${toolSel}[data-tool]`).count()) === 1,
  );
  const mapW = () => p.$eval(".mapbox", (e) => e.getBoundingClientRect().width);
  await toTool(p);
  const y0 = await p.evaluate(() => scrollY);
  const w0 = await mapW();
  await p.click('button[aria-label="Hide inputs"]');
  await p.waitForSelector(`${toolSel}[data-left="closed"]`);
  await p.click('button[aria-label="Hide result"]');
  await p.waitForSelector(`${toolSel}[data-right="closed"]`);
  await p.waitForTimeout(600);
  const w1 = await mapW();
  check("hiding both panels widens the map", w1 > w0 + 500, `${w0} → ${w1}`);
  check(
    "panels never move the page",
    Math.abs((await p.evaluate(() => scrollY)) - y0) < 2,
  );
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await p.waitForSelector(`${toolSel}[data-left="open"][data-right="open"]`);
}

/** 360 / 1440 px in light and dark: no sideways scroll, no errors, screenshots. */
export async function checkWidths(name, url, readySel) {
  for (const scheme of ["light", "dark"]) {
    for (const width of [360, 1440]) {
      const { ctx, p } = await open({
        viewport: { width, height: 900 },
        colorScheme: scheme,
      });
      await p.goto(url);
      await p.waitForSelector(readySel);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      check(
        `${scheme} ${width}px: no sideways scroll`,
        sw <= width,
        String(sw),
      );
      await toTool(p);
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${name}-${scheme}-${width}.png` });
      if (width === 360)
        await p.screenshot({
          path: `${name}-${scheme}-${width}-full.png`,
          fullPage: true,
        });
      check(
        `${scheme} ${width}px: no console errors`,
        p.errors.length === 0,
        p.errors.join(" | "),
      );
      await ctx.close();
    }
  }
}

/** Smallest gap (px) between the SVG map's points / pins / lines and the map's edges. */
export async function pointsGap(p) {
  return p.evaluate(() => {
    const box = document.querySelector(".mapbox").getBoundingClientRect();
    const els = document.querySelectorAll(
      ".zmap .pt, .zmap .po, .zmap .pin, .zmap .dline",
    );
    let gap = Infinity;
    for (const e of els) {
      const r = e.getBoundingClientRect();
      gap = Math.min(
        gap,
        r.left - box.left,
        r.top - box.top,
        box.right - r.right,
        box.bottom - r.bottom,
      );
    }
    return els.length ? Math.round(gap) : -1;
  });
}

/** Sideways scroll inside an element (scrollWidth over clientWidth, px). */
export const sideScroll = (p, sel) =>
  p.evaluate((s) => {
    const el = document.querySelector(s);
    return el.scrollWidth - el.clientWidth;
  }, sel);
