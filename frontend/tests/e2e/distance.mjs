// ZIP code distance (/zip-code-distance/): single (ZIP, city, bare name, errors,
// swap, km, links, copy), bulk (example, 1,000 lines, errors, leading zeros,
// Excel / CSV / copy, #bulk), BOTH maps (line + pins, camera, buttons), panels,
// 360 px light / dark, no console errors. Waits on data attributes, not sleeps.
import {
  pointsGap,
  BASE,
  CAMERA_ZOOM_TOLERANCE,
  browser,
  check,
  checkPanels,
  checkSameCamera,
  checkWidths,
  download,
  excelColumnTypes,
  failCount,
  open,
  press,
  screenOf,
  settled,
  streetOn,
  toTool,
  zipPoints,
} from "./helpers.mjs";

const PAGE = `${BASE}zip-code-distance/`;
const TOOL = ".disttool";
const ready = (p) => p.waitForSelector('.resultbox[data-status="ready"]');
const miles = async (p) =>
  Number(await p.getAttribute(".big[data-miles]", "data-miles"));
/** Fill both fields, press "Find distance", wait until the URL carries the new pair. */
async function calc(p, from, to) {
  await p.fill("#from", from);
  await p.fill("#to", to);
  await p.click('button:has-text("Find distance")');
  await p.waitForFunction(
    ([f, t]) => {
      const q = new URLSearchParams(location.search);
      const box = document.querySelector(".resultbox");
      return (
        q.get("from") === f &&
        q.get("to") === t &&
        box.dataset.status === "ready"
      );
    },
    [from.trim(), to.trim()],
  );
}
/** Submit and wait until the errors match (status error). */
async function calcError(p, from, to, fromErr, toErr) {
  await p.fill("#from", from);
  await p.fill("#to", to);
  await p.click('button:has-text("Find distance")');
  await p.waitForFunction(
    ([fe, te]) =>
      !!document.querySelector("#from-err") === fe &&
      !!document.querySelector("#to-err") === te,
    [fromErr, toErr],
  );
}
const TX = await zipPoints("tx");

// ---------- 1. First load: example 77002 → 77584 ----------
{
  const { ctx, p } = await open();
  await p.goto(PAGE);
  await ready(p);
  const mi = await miles(p);
  check("example 77002 → 77584 ≈ 14.8 mi", mi > 14 && mi < 15.5, String(mi));
  const sub = await p.textContent(".resultbox .sub");
  check(
    "other unit (km) + direction south",
    /km/.test(sub) && /77584 is south of 77002/.test(sub),
    sub,
  );
  const ends = await p.locator(".ends > div").allTextContents();
  check(
    "both ends with city and county",
    /Houston, TX · Harris County/.test(ends[0]) && /Pearland, TX/.test(ends[1]),
    ends.join(" | "),
  );
  check(
    "static HTML: one H1, 6 FAQ, 12 example rows",
    (await p.locator("h1").count()) === 1 &&
      (await p.locator(".faq-grid details").count()) === 6 &&
      (await p.locator(".dtable tbody tr").count()) === 12,
  );
  check(
    "note: straight line, not driving (panel help)",
    /not driving distance/i.test(await p.textContent(".panel")),
  );
  check(
    "no console errors (first load)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );

  // Swap → reverse direction, URL follows.
  await p.click('button[aria-label="Swap the two places"]');
  await p.waitForFunction(() =>
    /77002 is north of 77584/.test(
      document.querySelector(".resultbox .sub")?.textContent ?? "",
    ),
  );
  check("swap → 77002 is north of 77584", true);
  check(
    "URL follows (?from=77584&to=77002)",
    p.url().endsWith("?from=77584&to=77002"),
    p.url(),
  );
  check("swap keeps the distance", Math.abs((await miles(p)) - mi) < 0.001);

  // City, bare name.
  await calc(p, "77002", "Pearland, TX");
  check(
    "“Pearland, TX” → city point",
    /Middle of its \d+ ZIP codes/.test(await p.textContent(".ends")),
    await p.textContent(".ends"),
  );
  // A bare name in several states: "Did you mean" list, a pick measures.
  await calcError(p, "Pasadena", "77002", true, false);
  const offered = await p
    .locator("#from-choices .choice")
    .evaluateAll((b) => b.map((x) => x.dataset.choice));
  check(
    "bare “Pasadena” → Did you mean (CA, TX, MD), no silent pick",
    ["Pasadena, CA", "Pasadena, TX", "Pasadena, MD"].every((c) =>
      offered.includes(c),
    ) && !(await p.$(".resultbox .big")),
    offered.join(" | "),
  );
  await p.click('#from-choices .choice[data-choice="Pasadena, TX"]');
  await p.waitForFunction(
    () => new URLSearchParams(location.search).get("from") === "Pasadena, TX",
  );
  const pas = await p.textContent(".ends > div:first-child b");
  check("pick “Pasadena, TX” → measured from it", pas === "Pasadena, TX", pas);

  // Errors per field.
  await calcError(p, "7700", "123456", true, true);
  check(
    "4 digits → “Did you mean 07700?”",
    /Did you mean 07700\?/.test(await p.textContent("#from-err")),
  );
  check(
    "6 digits → own error under To",
    /extra number/.test(await p.textContent("#to-err")),
  );
  check(
    "fields marked invalid",
    (await p.getAttribute("#from", "aria-invalid")) === "true",
  );
  await calcError(p, "77002", "qqqqzz", false, true);
  check(
    "unknown text → error under To only",
    (await p.textContent("#to-err")).length > 5,
    await p.textContent("#to-err"),
  );

  // Km.
  await calc(p, "77002", "10001");
  const nyc = await miles(p);
  await p.click('label:has-text("Kilometers")');
  await p.waitForFunction(() =>
    /km/.test(document.querySelector(".big small")?.textContent ?? ""),
  );
  const big = (await p.textContent(".big")).replace(/[^\d.]/g, "");
  check(
    "km switch: number in km",
    Math.abs(Number(big) - nyc * 1.609344) < 1,
    `${big} vs ${nyc}`,
  );
  check(
    "10001 is northeast of 77002",
    /10001 is northeast of 77002/.test(await p.textContent(".resultbox .sub")),
  );

  // Copy.
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click('button:has-text("Copy result")');
  await p.waitForFunction(async () =>
    (await navigator.clipboard.readText()).startsWith("77002 to 10001:"),
  );
  check("copy result: text with both ZIPs", true);

  // Radius link → home results.
  const href = await p.getAttribute('.dact a[href^="/"]', "href");
  check(
    "radius link: ceil(miles) ring",
    href.includes("10001") === false && /#/.test(href) && href.length > 2,
    href,
  );
  await p.click(".dact a.btn-brand");
  await p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 });
  check(
    "radius link opens the radius tool with results",
    p.url().startsWith(BASE),
    p.url(),
  );
  await ctx.close();
}

// ---------- 2. Link ?from=&to=, leading zeros ----------
{
  const { ctx, p } = await open();
  await p.goto(`${PAGE}?from=02108&to=01001`);
  await ready(p);
  check(
    "?from=02108&to=01001 → fields filled",
    (await p.inputValue("#from")) === "02108" &&
      (await p.inputValue("#to")) === "01001",
  );
  const mi = await miles(p);
  check("02108 → 01001 ≈ 80 mi", mi > 70 && mi < 95, String(mi));
  check(
    "no console errors (link)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 3a. Bulk across the US: map fits all, same place, data error ----------
for (const w of [1280, 1440]) {
  const { p, ctx } = await open({ viewport: { width: w, height: 900 } });
  await p.goto(`${PAGE}#bulk`);
  await p.waitForSelector('.bulk-out[data-status="ready"]');
  await toTool(p);
  await p.waitForTimeout(800);
  const gap = await pointsGap(p);
  check(
    `${w}px bulk map: every line and pin inside, with room (gap ${gap}px ≥ 30)`,
    gap >= 30,
  );
  await p.fill("#bulk-lines", ["77002, 77002", "77002, 10001"].join("\n"));
  await p.click('button:has-text("Calculate all")');
  await p.waitForFunction(
    () => document.querySelector(".bulk-out")?.dataset.rows === "2",
  );
  check(
    `${w}px same ZIP twice: 0.0 mi, no direction (not "north")`,
    /–\s*$/.test(await p.textContent('tr[data-line="1"]')) &&
      !/north/.test(await p.textContent('tr[data-line="1"]')),
    await p.textContent('tr[data-line="1"]'),
  );
  // A data file that fails: the error shows in the result panel, not under "From".
  await p.route("**/data/us/zips/ak.json", (r) => r.abort());
  await p.fill("#bulk-lines", "99501, 99502");
  await p.click('button:has-text("Calculate all")');
  await p.waitForSelector('.bulk-out[data-status="error"] .bulk-error');
  check(
    `${w}px bulk data error: in the result panel, "From" field has no error`,
    /previous list/.test(await p.textContent(".bulk-error")) &&
      (await p.getAttribute("#bulk-from", "aria-invalid")) === null &&
      (await p.locator(".bulk-out tbody tr").count()) === 2,
  );
  await ctx.close();
}

// ---------- 3b. Bulk map: numbered markers, hover card, row ↔ line, BOTH maps ----------
{
  const { p, ctx } = await open();
  await p.goto(`${PAGE}#bulk`);
  await p.waitForSelector('.bulk-out[data-status="ready"]');
  const TO = { 1: "10001", 2: "60601", 3: "94103", 4: "33101" };
  await p.fill(
    "#bulk-lines",
    Object.values(TO)
      .map((z) => `77002, ${z}`)
      .join("\n"),
  );
  await p.click('button:has-text("Calculate all")');
  await p.waitForFunction(
    () => document.querySelector(".bulk-out")?.dataset.rows === "4",
  );
  await toTool(p);
  await settled(p, ".zmap");
  const marks = await p.$$eval(".zmap .lmark[data-line]", (els) =>
    els.map((e) => e.dataset.line).join(","),
  );
  check("SVG: a numbered marker per line (1–4)", marks === "1,2,3,4", marks);
  await p.hover('.zmap .lmark[data-line="3"]');
  await p.waitForSelector(".mapbox .tip:not([hidden])");
  const tip = (await p.textContent(".mapbox .tip")).replace(/\s+/g, " ");
  check(
    "SVG: marker hover card = line, ZIPs, city, mi and km",
    /Line 3 · 77002 → 94103/.test(tip) &&
      /San Francisco, CA/.test(tip) &&
      / mi · .* km/.test(tip),
    tip,
  );
  check(
    "SVG: marker hover → table row 3 highlighted, line drawn thick",
    (await p.getAttribute('tr[data-line="3"]', "class")) === "hl" &&
      !!(await p.$('.zmap .lhl[data-hl-line="3"] .dline-hl')),
  );
  await p.hover('tr[data-line="2"]');
  check(
    "SVG: table row hover → that line highlighted on the map",
    !!(await p.$('.zmap .lhl[data-hl-line="2"]')) &&
      !(await p.$('.zmap .lhl[data-hl-line="3"]')),
  );
  await p.mouse.move(5, 5);
  check("SVG: mouse away → no highlight", !(await p.$(".zmap .lhl")));
  // 1,000 lines: numbers that would overlap are hidden, the rest stay readable.
  const zips = [...(await zipPoints("tx")).keys()].slice(0, 1000);
  await p.fill("#bulk-lines", zips.map((z) => `77002, ${z}`).join("\n"));
  await p.click('button:has-text("Calculate all")');
  await p.waitForFunction(
    () => Number(document.querySelector(".bulk-out")?.dataset.rows) > 900,
  );
  await settled(p, ".zmap");
  const shown = Number(await p.getAttribute(".zmap .lmarks", "data-markers"));
  const overlaps = await p.$$eval(".zmap .lmark rect", (els) => {
    const r = els.map((e) => e.getBoundingClientRect());
    let n = 0;
    for (let i = 0; i < r.length; i++)
      for (let j = i + 1; j < r.length; j++)
        if (
          r[i].left < r[j].right - 1 &&
          r[j].left < r[i].right - 1 &&
          r[i].top < r[j].bottom - 1 &&
          r[j].top < r[i].bottom - 1
        )
          n++;
    return n;
  });
  check(
    "SVG 1,000 lines: some numbers shown, none overlap",
    shown > 5 && shown < 1000 && overlaps === 0,
    `${shown} shown, ${overlaps} overlaps`,
  );
  // Street map: same markers, card and highlight.
  await p.fill(
    "#bulk-lines",
    Object.values(TO)
      .map((z) => `77002, ${z}`)
      .join("\n"),
  );
  await p.click('button:has-text("Calculate all")');
  await p.waitForFunction(
    () => document.querySelector(".bulk-out")?.dataset.rows === "4",
  );
  await streetOn(p);
  await p.waitForTimeout(1500);
  const sf = (await zipPoints("ca")).get("94103");
  const [x, y] = await screenOf(p, ".street-map", sf);
  await p.mouse.move(x, y);
  await p.waitForFunction(() =>
    /Line 3/.test(document.querySelector(".mapbox .tip")?.textContent ?? ""),
  );
  check(
    "street: marker hover card + table row 3 highlighted",
    (await p.getAttribute('tr[data-line="3"]', "class")) === "hl" &&
      (await p.getAttribute(".street-map", "data-hl-line")) === "3",
  );
  await p.hover('tr[data-line="1"]');
  check(
    "street: table row hover → line 1 highlighted",
    (await p.getAttribute(".street-map", "data-hl-line")) === "1",
  );
  await p.screenshot({
    path: "shot-distance-bulk-street-hover.png",
  });
  await p.click("button[data-street]");
  await p.hover('tr[data-line="3"]');
  await p.screenshot({ path: "shot-distance-bulk-svg-hover.png" });
  check(
    "no console errors (markers)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 3. Bulk ----------
{
  const { ctx, p } = await open();
  await p.goto(`${PAGE}#bulk`);
  await p.waitForSelector('.bulk-out[data-status="ready"]');
  check(
    "#bulk opens the bulk tab",
    (await p.getAttribute("#dmode-tab-bulk", "aria-selected")) === "true",
  );
  check(
    "bulk example: 5 distances, no problems",
    (await p.getAttribute(".bulk-out", "data-rows")) === "5" &&
      (await p.getAttribute(".bulk-out", "data-problems")) === "0",
  );
  const run = async (text, from = "77002") => {
    await p.fill("#bulk-lines", text);
    await p.fill("#bulk-from", from);
    await p.click('button:has-text("Calculate all")');
    await p.waitForFunction(
      (n) => {
        const o = document.querySelector(".bulk-out");
        return (
          o.dataset.status === "ready" &&
          Number(o.dataset.rows) + Number(o.dataset.problems) === n
        );
      },
      text.split("\n").filter((l) => l.trim()).length > 1000
        ? 1000
        : text.split("\n").filter((l) => l.trim()).length,
    );
  };
  // Per-line errors.
  await run("7700 10001\nabc 10001\n77002 99999\n77002 10001 77584\n77584");
  const errs = await p.locator("tr.bad .line-err").allTextContents();
  check(
    "per-line errors: 4 problems, 1 distance",
    errs.length === 4 &&
      (await p.getAttribute(".bulk-out", "data-rows")) === "1",
    errs.join(" | "),
  );
  check(
    "… messages say what to fix",
    /07700/.test(errs[0]) &&
      /not a ZIP code/.test(errs[1]) &&
      /99999 was not found/.test(errs[2]) &&
      /one pair per line/.test(errs[3]),
  );
  // Single ZIP without From.
  await run("77584\n10001", "");
  check(
    "single ZIPs without From → ask for one",
    /“From” ZIP/.test(await p.textContent("tr.bad .line-err")),
  );

  // 1,000 lines + leading zeros.
  const zips = [...TX.keys()].slice(0, 500);
  const lines = Array.from({ length: 1000 }, (_, i) =>
    i % 2 ? `02108, ${zips[i % 500]}` : `01001 ${zips[i % 500]}`,
  );
  const t0 = Date.now();
  await run(lines.join("\n"));
  check(
    "1,000 lines → 1,000 distances",
    (await p.getAttribute(".bulk-out", "data-rows")) === "1000",
    `${Date.now() - t0} ms`,
  );
  check(
    "table shows 300 rows + “Show more”",
    (await p.locator(".bulk-out tbody tr").count()) === 300 &&
      (await p.locator(".more-btn").count()) === 1,
  );
  check(
    "no “only the first” note at exactly 1,000",
    !/only the first/.test(await p.textContent(".bulk-sum")),
  );
  const csv = await download(p, TOOL, "csv");
  const rows = csv.buf.toString("utf8").replace("﻿", "").trim().split(/\r\n/);
  check("CSV: file name", csv.name === "areazips-distances.csv", csv.name);
  check(
    "CSV: header",
    rows[0] ===
      "ZIP code (from),ZIP code (to),City (to),State (to),Miles,Km,Direction",
    rows[0],
  );
  check(
    "CSV: 1,000 rows, leading zeros kept",
    rows.length === 1001 &&
      rows[1].startsWith("01001,") &&
      rows[2].startsWith("02108,"),
    rows[1],
  );
  const jsBefore = p.requests.filter((u) => /\.js/.test(u)).length;
  const x = await download(p, TOOL, "xlsx");
  const a = excelColumnTypes(x.buf, "A");
  const bcol = excelColumnTypes(x.buf, "B");
  check(
    "Excel: ZIP columns stored as text",
    a.types.length === 1001 &&
      a.types.every((t) => t === "s") &&
      bcol.types.every((t) => t === "s"),
    `A ${a.types.length} ${[...new Set(a.types)]} B ${bcol.types.length} ${[...new Set(bcol.types)]}`,
  );
  check("Excel: 01001 stays 01001", a.strings.includes(">01001<"));
  check("Excel: About sheet", a.about);
  check(
    "Excel library loaded only on click",
    p.requests.filter((u) => /\.js/.test(u)).length > jsBefore,
  );
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click(`${TOOL} [data-export="copy"]`);
  await p.waitForSelector(
    `${TOOL} .exports-box[data-status="done"][data-kind="copy"]`,
  );
  const tsv = (await p.evaluate(() => navigator.clipboard.readText())).split(
    "\n",
  );
  check(
    "copy table: tab-separated with header",
    tsv[0].split("\t").length === 7 &&
      tsv.length === 1001 &&
      tsv[1].startsWith("01001\t"),
    tsv[0],
  );
  // 1,001 lines → truncated.
  await run([...lines, "77002 10001"].join("\n"));
  check(
    "1,001 lines → only the first 1,000 + note",
    /only the first 1,000 lines/.test(await p.textContent(".bulk-sum")),
  );
  // Bulk map: points + lines only.
  await toTool(p);
  check("bulk map: lines drawn", (await p.locator(".zmap .dline").count()) > 0);
  check(
    "no console errors (bulk)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 4. Both maps: line + pins, camera, buttons never change the result ----------
{
  const { ctx, p } = await open();
  await p.goto(PAGE);
  await ready(p);
  await toTool(p);
  await settled(p, ".zmap");
  await p.waitForSelector(".zmap path.ol");
  check(
    "SVG map: US state outlines as background (51)",
    (await p.locator(".zmap path.ol").count()) === 51,
  );
  check(
    "SVG map: one line with label",
    (await p.locator(".zmap .dline").count()) === 1 &&
      /mi/.test(await p.textContent(".zmap .dline-lbl")),
  );
  check(
    "SVG map: two pins",
    (await p.locator(".zmap .pin-body").count()) === 2,
  );
  const [w, s, e, n] = (await p.getAttribute(".zmap", "data-bbox"))
    .split(",")
    .map(Number);
  const inBox = ([lng, lat]) => lng > w && lng < e && lat > s && lat < n;
  check(
    "SVG map shows both ends",
    inBox(TX.get("77002")) && inBox(TX.get("77584")),
  );
  const at = await screenOf(p, ".zmap", TX.get("77584"));
  await p.mouse.move(...at);
  await p.waitForSelector(".tip:not([hidden])");
  check("SVG map: hover tooltip", /77584/.test(await p.textContent(".tip")));
  const mi = await miles(p);
  const same = async (what) => {
    await p.waitForTimeout(300);
    check(`${what}: result unchanged`, (await miles(p)) === mi);
  };
  for (const map of ["svg", "street"]) {
    if (map === "street") {
      await checkSameCamera(p);
      await same("[street] Street map button");
      await p.waitForTimeout(800);
      const pt = await screenOf(p, ".street-map", TX.get("77584"));
      await p.mouse.move(...pt);
      await p.waitForSelector(".tip:not([hidden])");
      check(
        "street map: hover tooltip",
        /77584/.test(await p.textContent(".tip")),
      );
      await p.screenshot({ path: "distance-street.png" });
    }
    for (const label of ["Zoom in", "Zoom out", "Show both ends"]) {
      await press(p, label);
      await same(`[${map}] ${label}`);
    }
    await p.click(".key-toggle");
    await same(`[${map}] key toggle`);
    await p.click(".key-toggle");
    await press(p, "Full screen");
    await p.waitForSelector('button[data-fullscreen="on"]');
    await same(`[${map}] full screen`);
    await press(p, "Exit full screen");
    await p.waitForSelector('button[data-fullscreen="off"]');
  }
  await settled(p, ".street-map");
  const stZoom = Number(await p.getAttribute(".street-map", "data-zoom"));
  await p.click("button[data-street]");
  await p.waitForSelector(".zmap");
  await settled(p, ".zmap");
  const back = Number(await p.getAttribute(".zmap", "data-zoom"));
  check(
    "back to SVG keeps the camera",
    Math.abs(back - stZoom) <= CAMERA_ZOOM_TOLERANCE,
    `${stZoom} → ${back}`,
  );
  check(
    "no console errors (maps)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 5. Panels ----------
{
  const { ctx, p } = await open({ viewport: { width: 1440, height: 1000 } });
  await p.goto(PAGE);
  await ready(p);
  await p.evaluate(() => localStorage.removeItem("az-panels-dist-tool"));
  await checkPanels(p, TOOL);
  check("result still there after panels", (await miles(p)) > 14);
  await ctx.close();
}

// ---------- 6. Widths + themes ----------
await checkWidths("distance", PAGE, '.resultbox[data-status="ready"]');

await browser.close();
process.exit(failCount() ? 1 : 0);
