// US ZIP code map (/zip-code-map/): light first view, search (ZIP / city / county),
// #zip= and #q= links, state select, color modes, toggles, detail card links,
// ZIPs in view + exports, BOTH maps (SVG + street), panels, smart header,
// 360 px, light / dark, no console errors. Waits on data attributes, not sleeps.
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../package.json", import.meta.url));
const { unzipSync, strFromU8 } = require("fflate");

const BASE = process.env.BASE ?? "http://localhost:4173/";
const PAGE = `${BASE}zip-code-map/`;
let fails = 0;
const check = (name, ok, info = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};

const b = await chromium.launch();

/** New page with error + request logs. */
async function open(opts = {}) {
  const ctx = await b.newContext({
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
const go = async (p, hash = "") => {
  await p.goto(PAGE + hash);
  if (hash) await p.reload(); // a hash-only change does not reload
};
const ready = (p, st) =>
  p.waitForSelector(`.side[data-status="ready"][data-state="${st}"]`);
const card = (p, zip) => p.waitForSelector(`.zcard[data-zip="${zip}"]`);
const toTool = (p) =>
  p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(
      0,
      document.querySelector(".maptool").getBoundingClientRect().top +
        scrollY -
        70,
    );
  });
const dataReq = (p, part) => p.requests.filter((u) => u.includes(part));
const inViewCount = (p) =>
  p.evaluate(() =>
    Number(document.querySelector("[data-inview-count]").dataset.inviewCount),
  );
/** Wait until the ZIPs-in-view list has caught up with the map (count > 0). */
const inViewReady = (p) =>
  p.waitForFunction(
    () =>
      Number(
        document.querySelector("[data-inview-count]").dataset.inviewCount,
      ) > 0,
  );

// ZIP points from the site's own data (to click a ZIP on the map).
const tx = await (await fetch(`${BASE}data/us/zips/tx.json`)).json();
const F = (n) => tx.fields.indexOf(n);
const POINT = new Map(
  tx.rows.map((r) => [String(r[F("zip")]), [r[F("lng")], r[F("lat")]]]),
);
/** Equal reads in a row, 300 ms apart (600 ms > the 400 ms refit after a resize). */
const SETTLED_READS = 2;

/**
 * Wait until a map's camera (visible box, zoom, size) and the page scroll have
 * not changed for 600 ms (fits / animations done). Same rule as helpers.mjs;
 * this suite does not import helpers.mjs (it runs its own browser).
 */
async function settled(p, sel) {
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

/** Zoom difference allowed when the street map takes over the SVG map's camera. */
const CAMERA_ZOOM_TOLERANCE = 0.05;

/** Open the street map and check it starts at the SVG map's zoom (both read when idle). */
async function checkSameCamera(p) {
  await settled(p, ".zmap");
  const svgZoom = Number(await p.getAttribute(".zmap", "data-zoom"));
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.waitForSelector(".street-map[data-zoom]");
  await settled(p, ".street-map");
  const stZoom = Number(await p.getAttribute(".street-map", "data-zoom"));
  check(
    "street map opens at the same camera",
    Math.abs(stZoom - svgZoom) <= CAMERA_ZOOM_TOLERANCE,
    `${svgZoom} → ${stZoom}`,
  );
}

/** Screen point of a lng/lat inside a map element (its data-bbox is the visible box). */
async function screenOf(p, sel, [lng, lat]) {
  await settled(p, sel);
  const el = await p.$(sel);
  const box = await el.boundingBox();
  const [w, s, e, n] = (await el.getAttribute("data-bbox"))
    .split(",")
    .map(Number);
  const mercY = (d) => Math.log(Math.tan(Math.PI / 4 + (d * Math.PI) / 360));
  const fy = sel.includes("street")
    ? (mercY(n) - mercY(lat)) / (mercY(n) - mercY(s))
    : (n - lat) / (n - s);
  return [box.x + ((lng - w) / (e - w)) * box.width, box.y + fy * box.height];
}

// ---------- 1. First view: outline only (light), no ZIP shapes ----------
{
  const { ctx, p } = await open();
  await go(p);
  await p.waitForSelector(".zmap path.ol");
  const outlineReq = dataReq(p, "states-outline.json").length;
  const heavy = p.requests.filter((u) =>
    /\/data\/us\/(shapes|shapes-detail|zips|neighbors)\//.test(u),
  );
  check("first view loads states-outline.json once", outlineReq === 1);
  check(
    "first view loads no ZIP shapes / lists",
    heavy.length === 0,
    heavy.join(" "),
  );
  check(
    "51 state outlines drawn",
    (await p.locator(".zmap path.ol").count()) === 51,
  );
  // US view fills the map: the 48 states span ≥ 88% of the map width or height.
  for (const panels of ["open", "closed"]) {
    if (panels === "closed") {
      await toTool(p);
      await p.click('button[aria-label="Hide controls"]');
      await p.click('button[aria-label="Hide details"]');
      await p.waitForSelector(
        '.maptool[data-left="closed"][data-right="closed"]',
      );
      await p.waitForTimeout(900);
      await settled(p, ".zmap");
    }
    const fill = await p.evaluate(() => {
      const m = document.querySelector(".zmap").getBoundingClientRect();
      const boxes = [...document.querySelectorAll(".zmap path.ol")]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width < m.width * 0.6 && r.left > m.left - 50); // skip AK / HI off screen
      const l = Math.min(...boxes.map((r) => r.left));
      const r = Math.max(...boxes.map((b) => b.right));
      const t = Math.min(...boxes.map((b) => b.top));
      const bt = Math.max(...boxes.map((b) => b.bottom));
      return Math.max((r - l) / m.width, (bt - t) / m.height);
    });
    check(
      `US view fills the map (panels ${panels})`,
      fill >= 0.88,
      fill.toFixed(2),
    );
  }
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await p.evaluate(() => localStorage.removeItem("az-panels-map-tool"));
  check(
    "static HTML: H1, 6 FAQ, 5 state cards",
    (await p.locator("h1").count()) === 1 &&
      (await p.locator(".faq-grid details").count()) === 6 &&
      (await p.locator(".state-cards a").count()) === 5,
  );
  // Click Texas on the outline map → Texas loads.
  await toTool(p);
  const [x, y] = await screenOf(p, ".zmap", [-99.5, 31.5]);
  await p.mouse.click(x, y);
  await ready(p, "tx");
  check("click a state outline → that state loads", true);
  check(
    "state select shows Texas",
    (await p.inputValue("#map-state")) === "tx",
  );
  check(
    "no console errors (first view)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 2. Links: #zip= and #q= ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=77002");
  await card(p, "77002");
  await ready(p, "tx");
  const chips = await p.locator(".zcard .chips button").allTextContents();
  check(
    "#zip=77002 → detail card, 8 neighbors",
    chips.length === 8 && chips.includes("77003"),
    chips.join(","),
  );
  await p.waitForSelector(".zmap .zp-sel");
  check("selected ZIP has the yellow outline", true);
  check(
    "search box shows the ZIP",
    (await p.inputValue("#map-search")) === "77002",
  );
  // Neighbor chip → selects it, link follows.
  await p.click('.zcard .chips button[data-zip="77003"]');
  await card(p, "77003");
  check(
    "neighbor chip → 77003 selected",
    p.url().endsWith("#zip=77003"),
    p.url(),
  );
  await ctx.close();

  const q = await open();
  await go(q.p, "#q=Pasadena");
  await q.p.waitForSelector(".zcard[data-group]");
  const name = await q.p.getAttribute(".zcard[data-group]", "data-group");
  const also = await q.p
    .locator('.zcard .nb:has(.cap:text("Also in")) button')
    .allTextContents();
  check(
    "#q=Pasadena (no state yet) → Pasadena, CA (most people)",
    name === "Pasadena, CA",
    name,
  );
  check(
    "… other states offered (TX, MD)",
    also.includes("TX") && also.includes("MD"),
    also.join(","),
  );
  await q.p.click('.zcard .chips button:text("TX")');
  await q.p.waitForSelector('.zcard[data-group="Pasadena, TX"]');
  check("“Also in TX” → Pasadena, TX", true);
  const grey = await q.p.locator(".zmap path.zp.on.off").count();
  check("ZIPs outside the group are grey", grey > 100, String(grey));
  await q.ctx.close();
}

// ---------- 3. Search box: ZIP, city, county, errors ----------
{
  const { ctx, p } = await open();
  await go(p);
  const search = async (text) => {
    await p.fill("#map-search", text);
    await p.press("#map-search", "Enter");
  };
  await search("10001");
  await card(p, "10001");
  await ready(p, "ny");
  check("search ZIP 10001 → New York loads", p.url().endsWith("#zip=10001"));
  await search("Austin, TX");
  await p.waitForSelector('.zcard[data-group="Austin, TX"]');
  check(
    "search “Austin, TX” → city group",
    p.url().includes("#q=Austin%2C%20TX"),
  );
  await search("Fort Bend County");
  await p.waitForSelector('.zcard[data-group="Fort Bend County, TX"]');
  check("search “Fort Bend County” → county group", true);
  await search("harris county texas");
  await p.waitForSelector('.zcard[data-group="Harris County, TX"]');
  check("search “harris county texas” → Harris County, TX", true);
  for (const [text, want] of [
    ["2108", "Did you mean 02108?"],
    ["770051", "check for an extra number"],
    ["99999", "was not found"],
    ["<b>Nowhere</b>", "Not found"],
  ]) {
    await search(text);
    await p.waitForFunction(
      (w) => document.querySelector("#map-search-err")?.textContent.includes(w),
      want,
    );
    const msg = await p.textContent("#map-search-err");
    const invalid = await p.getAttribute("#map-search", "aria-invalid");
    check(`error for “${text}”`, msg.includes(want) && invalid === "true", msg);
  }
  check(
    "HTML in the search is shown as text",
    (await p.locator("#map-search-err b").count()) === 0,
  );
  check(
    "no console errors (search)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 4. State select, colors, toggles ----------
{
  const { ctx, p } = await open();
  await go(p);
  await p.waitForSelector(".zmap path.ol");
  await p.selectOption("#map-state", "ca");
  await ready(p, "ca");
  await p.waitForSelector(".zmap path.zp.on");
  const states = new Set(
    dataReq(p, "/data/us/shapes/").map((u) => u.split("/").pop()),
  );
  check(
    "state select loads only that state's shapes",
    states.size === 1 && states.has("ca.json"),
    [...states].join(","),
  );
  const classes = async () =>
    p.$$eval(".zmap path.zp.on", (els) => {
      const set = new Set();
      for (const e of els) for (const c of e.classList) set.add(c);
      return [...set];
    });
  let c = await classes();
  check(
    "population colors: 5 shades",
    ["qnt0", "qnt4"].every((k) => c.includes(k)),
    c.join(" "),
  );
  const legend = async () =>
    (await p.textContent(".key-box")).replace(/\s+/g, " ");
  check(
    "legend: population groups",
    /Population.*Up to.*Over/.test(await legend()),
  );
  for (const [mode, want, title] of [
    ["land", "qnt4", "Land area"],
    ["county", "cty0", "County"],
    ["plain", "plain", "ZIP areas"],
  ]) {
    await p.click(`.colorby-opt:has(input[value="${mode}"]) .colorby-box`);
    await p.waitForFunction(
      (k) => document.querySelector(".zmap path.zp.on." + k),
      want,
    );
    check(`color by ${mode}`, (await legend()).includes(title));
  }
  await p.click('.colorby-opt:has(input[value="county"]) .colorby-box');
  c = await classes();
  await toTool(p);
  await p.screenshot({ path: "zipmap-county-ca.png" });
  check(
    "county colors use several palette colors",
    c.filter((k) => k.startsWith("cty")).length >= 6,
  );
  // No-data color: population with ZIPs that have no estimate (NY 11717 / 11798).
  await p.click('.colorby-opt:has(input[value="population"]) .colorby-box');
  await p.selectOption("#map-state", "ny");
  await ready(p, "ny");
  await p.waitForSelector('.zmap path.zp.on.nodata[data-z="11717"]');
  check(
    "ZIP without an estimate → “no data” color",
    (await legend()).includes("No data"),
  );
  // Toggles.
  await p.evaluate(() => {});
  const pos = await p.locator(".zmap rect.po").count();
  await p.uncheck('label:has-text("PO Box and unique ZIPs") input');
  await p.waitForFunction(() => !document.querySelector(".zmap rect.po"));
  check("PO Box toggle hides the squares", pos > 0);
  await p.mouse.move(10, 10);
  // Zoom in until labels show, then turn them off.
  // Quick clicks add up (each 1.4×): 10 clicks ≈ +4.9 zoom levels (state → labels).
  for (let i = 0; i < 10; i++) await p.click('button[aria-label="Zoom in"]');
  await p.waitForSelector(".zmap .lbls text");
  await p.uncheck('label:has-text("ZIP code labels") input');
  await p.waitForFunction(() => !document.querySelector(".zmap .lbls"));
  check("labels show zoomed in, toggle hides them", true);
  await ctx.close();
}

// ---------- 5. Detail card links, copy, map click, Esc ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=77002");
  await card(p, "77002");
  await ready(p, "tx");
  const href = (t) => p.getAttribute(`.zcard a:has-text("${t}")`, "href");
  const radius = await href("within 10 miles");
  check(
    "radius link prefilled",
    radius === "/#c=77002&r=10&u=mi&m=center",
    radius,
  );
  check(
    "distance link prefilled",
    (await href("Distance from")) === "/zip-code-distance/?from=77002",
  );
  check(
    "county link prefilled",
    (await href("County details")) === "/county-by-zip-code/?zip=77002",
  );
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click('.zcard button:has-text("Copy ZIP code")');
  await p.waitForFunction(
    async () => (await navigator.clipboard.readText()) === "77002",
  );
  check("copy button copies the ZIP", true);
  // Click 77003 on the SVG map → selected; click again → cleared.
  await toTool(p);
  await p.waitForTimeout(400);
  const at = await screenOf(p, ".zmap", POINT.get("77003"));
  await p.mouse.click(...at);
  await card(p, "77003");
  check("click a ZIP on the SVG map → its card", true);
  await p.mouse.click(...at);
  await p.waitForSelector('.side[data-tab="list"]');
  check("click it again → cleared, back to the list tab", true);
  check("… search box cleared", (await p.inputValue("#map-search")) === "");
  const at2 = await screenOf(p, ".zmap", POINT.get("77003"));
  check(
    "map keeps its place when the card changes",
    Math.abs(at2[1] - at[1]) < 2,
    `${at[1]} → ${at2[1]}`,
  );
  await p.mouse.click(...at2);
  await card(p, "77003");
  check(
    "map click → details tab",
    (await p.getAttribute(".side", "data-tab")) === "details",
  );
  check(
    "search box shows the clicked ZIP",
    (await p.inputValue("#map-search")) === "77003",
  );
  await p.keyboard.press("Escape");
  await p.waitForSelector('.side[data-tab="list"]');
  check("Esc in the map clears the selection → list tab", true);
  // Radius link opens the radius tool with that search.
  await p.goto(BASE + radius.slice(1));
  await p.waitForSelector('.results[data-status="ready"]');
  const n = await p.locator(".results tbody tr").count();
  check("radius link → radius tool shows results", n > 10, String(n));
  check(
    "no console errors (detail)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 6. ZIPs in view + exports ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=77002");
  await ready(p, "tx");
  await card(p, "77002");
  await inViewReady(p);
  await settled(p, ".zmap");
  await p.waitForTimeout(400); // the list follows the map 150 ms after it stops
  const count = await inViewCount(p);
  const bbox = (await p.getAttribute(".zmap", "data-bbox"))
    .split(",")
    .map(Number);
  const expected = [...POINT.values()].filter(
    ([x, y]) => x >= bbox[0] && x <= bbox[2] && y >= bbox[1] && y <= bbox[3],
  ).length;
  check(
    "ZIPs in view = ZIP points inside the map box",
    count === expected,
    `${count} vs ${expected}`,
  );
  check(
    "#zip link opens the details tab",
    (await p.getAttribute(".side", "data-tab")) === "details",
  );
  await p.click("#side-tab-list");
  await p.waitForSelector('.side[data-tab="list"]');
  const rows = await p.locator(".inview tbody tr[data-zip]").count();
  const tall = await p.$eval("#side-panel-list", (e) => {
    const r = e.getBoundingClientRect();
    const side = e.closest(".side").getBoundingClientRect();
    return r.bottom >= side.bottom - 2 && r.height > 600;
  });
  check("list tab uses the full panel height", tall);
  const visibleRows = await p.$eval("#side-panel-list .tbl-wrap", (e) =>
    Math.floor(e.clientHeight / 31),
  );
  check(
    "list shows many rows at once (not 1)",
    visibleRows >= 12,
    String(visibleRows),
  );
  check("table lists them", rows === Math.min(count, 300));
  const done = (k) =>
    p.waitForSelector(
      `.maptool .exports-box[data-status="done"][data-kind="${k}"]`,
    );
  const download = async (k) => {
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p
        .click(`.maptool [data-export="${k}"]`)
        .then(
          () =>
            k === "png" && p.click(".png-pop:popover-open [data-png-download]"),
        ),
    ]);
    await done(k);
    return {
      name: dl.suggestedFilename(),
      buf: await readFile(await dl.path()),
    };
  };
  const csv = await download("csv");
  const lines = csv.buf.toString("utf8").trim().split(/\r\n/);
  check("CSV: file name", csv.name === "areazips-zip-map-tx.csv", csv.name);
  check(
    "CSV: header",
    lines[0].replace("﻿", "") ===
      "ZIP code,Type,City,State,County,County FIPS,Land area (sq mi),ZCTA population estimate",
    lines[0],
  );
  check(
    "CSV: one row per ZIP in view",
    lines.length - 1 === count,
    `${lines.length - 1} vs ${count}`,
  );
  const jsBefore = p.requests.filter((u) => /\.js/.test(u)).length;
  const x = await download("xlsx");
  const files = unzipSync(new Uint8Array(x.buf));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  const aCells = [...sheet.matchAll(/<c r="A(\d+)"[^>]*t="(\w+)"/g)];
  check(
    "Excel: ZIP column stored as text",
    aCells.length > 1 && aCells.every((m) => m[2] === "s"),
  );
  check("Excel: About sheet", !!files["xl/worksheets/sheet2.xml"]);
  check(
    "Excel library loaded only on click",
    p.requests.filter((u) => /\.js/.test(u)).length > jsBefore,
  );
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click('.maptool [data-export="copy"]');
  await done("copy");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  check(
    "Copy ZIPs: comma list of the ZIPs in view",
    copied.split(", ").length === count,
  );
  // Row click → details tab with that ZIP; then back to the list.
  await p.click('.inview tbody tr[data-zip="77004"] .zip-btn');
  await p.waitForSelector('.side[data-tab="details"] .zcard[data-zip="77004"]');
  check("row click → details tab", true);
  await p.click("#side-tab-list");
  await p.waitForSelector('.side[data-tab="list"]');
  // Hover a row → map outline.
  await p.hover('.inview tbody tr[data-zip="77004"]');
  await p.waitForSelector(".zmap .zp-hl");
  check("row hover outlines the ZIP on the map", true);
  // Zoom out → more ZIPs in view.
  await p.click('button[aria-label="Zoom out"]');
  await p.waitForFunction(
    (n) =>
      Number(
        document.querySelector("[data-inview-count]").dataset.inviewCount,
      ) > n,
    count,
  );
  check("zoom out → list grows", true);
  check(
    "no console errors (exports)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 7. Both maps: same features on the street map ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=77002");
  await ready(p, "tx");
  await card(p, "77002");
  await toTool(p);
  await checkSameCamera(p);
  await p.waitForTimeout(800);
  const at = await screenOf(p, ".street-map", POINT.get("77003"));
  await p.mouse.move(...at);
  await p.waitForSelector(".tip:not([hidden])");
  check(
    "street map: hover tooltip",
    (await p.textContent(".tip")).includes("77003"),
  );
  await p.mouse.click(...at);
  await card(p, "77003");
  check("street map: click a ZIP → its card", true);
  await p.mouse.move(5, 5);
  await p.screenshot({ path: "zipmap-street.png" });
  const before = await inViewCount(p);
  await p.click('button[aria-label="Zoom out"]');
  await p.waitForFunction(
    (n) =>
      Number(
        document.querySelector("[data-inview-count]").dataset.inviewCount,
      ) > n,
    before,
  );
  check("street map: zoom out → ZIPs in view grows", true);
  await p.click('.zcard .chips button[data-zip="77004"]');
  await card(p, "77004");
  check("street map: neighbor chip works", true);
  await settled(p, ".street-map");
  const lastStreet = Number(await p.getAttribute(".street-map", "data-zoom"));
  await p.click("button[data-street]");
  await p.waitForSelector('.mapbox[data-map="svg"]');
  await settled(p, ".zmap");
  const backZoom = Number(await p.getAttribute(".zmap", "data-zoom"));
  check(
    "back to SVG keeps the camera",
    Math.abs(backZoom - lastStreet) <= CAMERA_ZOOM_TOLERANCE,
    `${lastStreet} → ${backZoom}`,
  );
  check(
    "no console errors (street map)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 8. Panels, smart header, full screen ----------
{
  const { ctx, p } = await open({ viewport: { width: 1280, height: 900 } });
  await go(p, "#zip=77002");
  await ready(p, "tx");
  await p.evaluate(() => localStorage.removeItem("az-panels-map-tool"));
  check(
    "tool box carries data-tool",
    (await p.locator("section.maptool[data-tool]").count()) === 1,
  );
  const mapW = () => p.$eval(".mapbox", (e) => e.getBoundingClientRect().width);
  await toTool(p); // the hide buttons on screen (a click would scroll to them)
  const y0 = await p.evaluate(() => scrollY);
  const w0 = await mapW();
  await p.click('button[aria-label="Hide controls"]');
  await p.waitForSelector('.maptool[data-left="closed"]');
  await p.click('button[aria-label="Hide details"]');
  await p.waitForSelector('.maptool[data-right="closed"]');
  await p.waitForTimeout(600);
  const w1 = await mapW();
  check("hiding both panels widens the map", w1 > w0 + 500, `${w0} → ${w1}`);
  check(
    "panels never move the page",
    Math.abs((await p.evaluate(() => scrollY)) - y0) < 2,
  );
  check(
    "closed strip shows the in-view count",
    /in view/.test(await p.textContent(".split-right .split-show")),
  );
  await p.reload();
  await p.waitForSelector('.maptool[data-left="closed"][data-right="closed"]');
  check("panel state remembered after reload", true);
  await p.click(".split-left .split-show");
  await p.click(".split-right .split-show");
  await p.waitForSelector('.maptool[data-left="open"][data-right="open"]');
  // Smart header: scroll into the tool, then up a little → header off the tool.
  const top = await p.evaluate(
    () =>
      document.querySelector("[data-tool]").getBoundingClientRect().top +
      scrollY,
  );
  await p.evaluate((v) => scrollTo({ top: v + 150, behavior: "instant" }), top);
  await p.mouse.move(700, 500);
  await p.mouse.wheel(0, 200);
  await p.waitForTimeout(300);
  await p.mouse.wheel(0, -120);
  await p.waitForTimeout(400);
  const covers = await p.evaluate(() => {
    const h = document.querySelector(".hdr").getBoundingClientRect();
    const t = document.querySelector("[data-tool]").getBoundingClientRect();
    return h.bottom > 1 && h.bottom > t.top && t.bottom > h.top;
  });
  check("smart header never covers the map tool", !covers);
  await p.click('button[aria-label="Full screen"]');
  await p.waitForSelector('button[data-fullscreen="on"]');
  const full = await p.$eval(".mapbox", (e) => e.getBoundingClientRect().width);
  check("full screen fills the screen", full >= 1279, String(full));
  await p.keyboard.press("Escape");
  await ctx.close();
}

// ---------- 9. 360 px + light / dark: no sideways scroll, no errors ----------
for (const scheme of ["light", "dark"]) {
  for (const width of [360, 1440]) {
    const { ctx, p } = await open({
      viewport: { width, height: 800 },
      colorScheme: scheme,
    });
    await go(p, "#zip=77002");
    await card(p, "77002");
    await ready(p, "tx");
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    check(`${scheme} ${width}px: no sideways scroll`, sw <= width, String(sw));
    const mapH = await p.$eval(
      ".mapbox",
      (e) => e.getBoundingClientRect().height,
    );
    check(`${scheme} ${width}px: map tall enough`, mapH >= 420, String(mapH));
    await toTool(p);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `zipmap-${scheme}-${width}.png` });
    if (width === 360)
      await p.screenshot({
        path: `zipmap-${scheme}-${width}-full.png`,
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

// ---------- 10. Search box sync, tabs with a group, map key ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=91103");
  await card(p, "91103");
  await ready(p, "ca");
  check("box shows 91103", (await p.inputValue("#map-search")) === "91103");
  await p.selectOption("#map-state", "ar");
  await ready(p, "ar");
  check(
    "state change clears the box (no 91103 next to Arkansas)",
    (await p.inputValue("#map-search")) === "",
  );
  check(
    "state change → list tab",
    (await p.getAttribute(".side", "data-tab")) === "list",
  );
  await p.fill("#map-search", "71602");
  await p.press("#map-search", "Enter");
  await card(p, "71602");
  // A neighbor in another state: the box follows the selected ZIP.
  const chip = await p.locator(".zcard .chips button").first().textContent();
  await p.click(".zcard .chips button >> nth=0");
  await card(p, chip);
  check(
    "neighbor chip → box shows that ZIP",
    (await p.inputValue("#map-search")) === chip,
    chip,
  );
  await p.fill("#map-search", "Fort Bend County, TX");
  await p.press("#map-search", "Enter");
  await p.waitForSelector('.side[data-tab="details"] .zcard[data-group]');
  check("group search → details tab with the group card", true);
  check(
    "box shows the group name",
    (await p.inputValue("#map-search")) === "Fort Bend County, TX",
  );
  // Map key: folds away on both maps, remembered after reload.
  await toTool(p);
  await p.click(".key-toggle");
  await p.waitForSelector(".key", { state: "hidden" });
  const folded = await p.$eval(".key-box", (e) => e.getBoundingClientRect());
  check(
    "ZIP map key folds to a small toggle",
    folded.height <= 34 && folded.width <= 230,
    `${folded.width}×${folded.height}`,
  );
  await p.screenshot({ path: "zipmap-key-closed.png" });
  await p.reload();
  await p.waitForSelector(".key-toggle");
  await p.waitForFunction(
    () =>
      document.querySelector(".key-toggle").getAttribute("aria-expanded") ===
      "false",
  );
  check("folded key remembered after reload", true);
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  check(
    "street map: key still folded (same key on both maps)",
    (await p.locator(".key").isHidden()) &&
      (await p.locator(".key-toggle").isVisible()),
  );
  await p.click(".key-toggle");
  await p.waitForSelector(".key", { state: "visible" });
  check("street map: key opens again", true);
  check(
    "no console errors (sync / key)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 11. Screenshots at 1440: details tab, list tab ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=77002");
  await card(p, "77002");
  await ready(p, "tx");
  await toTool(p);
  await settled(p, ".zmap");
  await p.screenshot({ path: "zipmap-tab-details.png" });
  await p.click("#side-tab-list");
  await p.waitForSelector('.side[data-tab="list"]');
  await toTool(p);
  await p.screenshot({ path: "zipmap-tab-list.png" });
  check("1440 screenshots taken", true);
  await ctx.close();
}

// ---------- 12. State fit: the whole state inside the map, centered ----------
{
  // State boxes from the outline file (decode the quantized TopoJSON arcs).
  const topo = await (await fetch(`${BASE}data/us/states-outline.json`)).json();
  const [kx, ky] = topo.transform.scale;
  const [tx0, ty0] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => [(x += dx) * kx + tx0, (y += dy) * ky + ty0]);
  });
  const ids = (a) =>
    typeof a === "number" ? [a < 0 ? ~a : a] : a.flatMap(ids);
  const boxOf = (code) => {
    const g = topo.objects.states.geometries.find(
      (x) => x.properties.st === code,
    );
    let pts = ids(g.arcs).flatMap((i) => arcs[i]);
    const lngs0 = pts.map((q) => q[0]);
    if (Math.max(...lngs0) - Math.min(...lngs0) > 180)
      pts = pts.map(([x, y]) => [x > 0 ? x - 360 : x, y]);
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const fitCheck = async (p, code, tag) => {
    await settled(p, ".zmap");
    const v = (await p.getAttribute(".zmap", "data-bbox"))
      .split(",")
      .map(Number);
    const s = boxOf(code);
    const inside = s[0] >= v[0] && s[1] >= v[1] && s[2] <= v[2] && s[3] <= v[3];
    const fill = Math.max(
      (s[2] - s[0]) / (v[2] - v[0]),
      (s[3] - s[1]) / (v[3] - v[1]),
    );
    const dx = Math.abs((s[0] + s[2]) / 2 - (v[0] + v[2]) / 2) / (v[2] - v[0]);
    // Vertical centering in projected units: the SVG map is flat in lat.
    const dy = Math.abs((s[1] + s[3]) / 2 - (v[1] + v[3]) / 2) / (v[3] - v[1]);
    check(
      `${tag}: ${code.toUpperCase()} fully inside, centered, fills the map`,
      inside && fill > 0.7 && dx < 0.05 && dy < 0.05,
      `fill ${fill.toFixed(2)} off ${dx.toFixed(3)}/${dy.toFixed(3)}`,
    );
  };
  for (const width of [1280, 1440]) {
    const { ctx, p } = await open({ viewport: { width, height: 900 } });
    await go(p);
    await p.evaluate(() => localStorage.removeItem("az-panels-map-tool"));
    await p.reload();
    await p.waitForSelector(".zmap path.ol");
    for (const code of ["ar", "tx", "ca", "fl", "ny", "ak"]) {
      await p.selectOption("#map-state", code);
      await ready(p, code);
      await fitCheck(p, code, `${width}px`);
    }
    // Panels closed, then full screen: the map refits to the whole state.
    await p.selectOption("#map-state", "ar");
    await ready(p, "ar");
    await p.click('button[aria-label="Hide controls"]');
    await p.click('button[aria-label="Hide details"]');
    await p.waitForSelector(
      '.maptool[data-left="closed"][data-right="closed"]',
    );
    await p.waitForTimeout(700);
    await fitCheck(p, "ar", `${width}px panels closed`);
    await p.click('button[aria-label="Full screen"]');
    await p.waitForSelector('button[data-fullscreen="on"]');
    await p.waitForTimeout(800);
    await fitCheck(p, "ar", `${width}px full screen`);
    await p.keyboard.press("Escape");
    await ctx.close();
  }
}

// ---------- 13. Map buttons never select, clear or switch tabs (both maps) ----------
{
  const { ctx, p } = await open();
  await go(p, "#zip=71612");
  await card(p, "71612");
  await ready(p, "ar");
  await p.click("#side-tab-list");
  await toTool(p);
  const same = async (what) => {
    await p.waitForTimeout(450);
    const tab = await p.getAttribute(".side", "data-tab");
    const sel = await p.$eval(".zcard", (e) => e.dataset.zip).catch(() => null);
    check(
      `${what}: ZIP stays selected, tab stays`,
      tab === "list" && sel === "71612",
      `${tab} ${sel}`,
    );
  };
  const press = async (label) => {
    const box = await p.locator(`button[aria-label="${label}"]`).boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  for (const mapName of ["svg", "street"]) {
    if (mapName === "street") {
      await p.click("button[data-street]");
      await p.waitForSelector('.street-map[data-status="ready"]', {
        timeout: 30000,
      });
      await same("[street] Street map button");
    }
    for (const label of ["Zoom in", "Zoom out", "Show the whole area"]) {
      await press(label);
      await same(`[${mapName}] ${label}`);
    }
    const zoomBefore = Number(
      await p.getAttribute(
        mapName === "svg" ? ".zmap" : ".street-map",
        "data-zoom",
      ),
    );
    await press("Show the whole area");
    await p.waitForTimeout(500);
    check(
      `[${mapName}] Fit shows the selected ZIP's area`,
      zoomBefore > 9,
      String(zoomBefore),
    );
    await p.click(".key-toggle");
    await same(`[${mapName}] key toggle (close)`);
    await p.click(".key-toggle");
    await same(`[${mapName}] key toggle (open)`);
    await press("Full screen");
    await p.waitForSelector('button[data-fullscreen="on"]');
    await same(`[${mapName}] full screen on`);
    await press("Exit full screen");
    await p.waitForSelector('button[data-fullscreen="off"]');
    await same(`[${mapName}] full screen off`);
  }
  await p.click("button[data-street]");
  await same("[svg] Street map button (off)");
  check(
    "no console errors (map buttons)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await b.close();
process.exit(fails ? 1 : 0);
