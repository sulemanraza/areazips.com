// County by ZIP code (/county-by-zip-code/): split ZIP (HUD + land shares,
// separate), single-county ZIP, Connecticut note, leading zeros, PO Box, errors,
// ?zip= link, details / other-ZIPs tabs (full chip list + its exports, no panel
// scroll), links to the other tools, copy, map click; bulk
// (example, invalid pieces, 1,000 ZIPs, Excel / CSV / copy, #bulk); BOTH maps;
// panels; 360 px light / dark; no console errors.
import {
  pointsGap,
  sideScroll,
  BASE,
  browser,
  check,
  checkPanels,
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

const PAGE = `${BASE}county-by-zip-code/`;
const TOOL = ".countytool";
const box = (zip) => `.countybox[data-zip="${zip}"][data-status="ready"]`;
const text = (p, sel) => p.textContent(sel).then((t) => t ?? "");
/** Type a ZIP, press "Find county", wait for its result. */
async function lookup(p, zip) {
  await p.fill("#county-zip", zip);
  await p.click('button:has-text("Find county")');
  await p.waitForSelector(box(zip));
}
/** Type something wrong and wait for the error text to match. */
async function lookupError(p, value, re) {
  await p.fill("#county-zip", value);
  await p.click('button:has-text("Find county")');
  await p.waitForFunction(
    (src) =>
      new RegExp(src).test(
        document.querySelector("#county-zip-err")?.textContent ?? "",
      ),
    re.source,
  );
  return text(p, "#county-zip-err");
}
const bars = (p, kind) =>
  p.$$eval(`.shares[data-kind="${kind}"] li`, (els) =>
    els.map((e) => [
      e.querySelector(".share-name").textContent,
      e.dataset.share,
    ]),
  );
const TX = await zipPoints("tx");

// ---------- 1. First load: split ZIP 77083 ----------
{
  const { ctx, p } = await open();
  await p.goto(PAGE);
  await p.waitForSelector(box("77083"));
  check(
    "example 77083 → Harris County",
    /Harris County/.test(await text(p, ".countybox .big")),
  );
  check(
    "split text: 61.7% of addresses, rest in Fort Bend",
    /Mostly – 61\.7% of addresses\. The rest is in Fort Bend County/.test(
      await text(p, ".countybox .sub"),
    ),
    await text(p, ".countybox .sub"),
  );
  const hud = await bars(p, "hud");
  const land = await bars(p, "land");
  check(
    "two HUD address bars (Harris 61.7%, Fort Bend 38.3%)",
    hud.length === 2 &&
      hud[0][0] === "Harris County" &&
      hud[0][1] === "0.6173" &&
      hud[1][0] === "Fort Bend County",
    JSON.stringify(hud),
  );
  check(
    "two land bars, separate (Harris 59.9%, Fort Bend 40.2%)",
    land.length === 2 && land[0][1] === "0.5985" && land[1][1] === "0.4015",
    JSON.stringify(land),
  );
  const titles = await p.locator(".shares-title").allTextContents();
  check(
    "labels + sources: HUD-USPS (with quarter) and Census 2020",
    /Share of addresses by county.*HUD-USPS ZIP–County crosswalk, \d{4} Q[1-4]/.test(
      titles[0],
    ) && /Share of land by county.*Census 2020/.test(titles[1]),
    titles.join(" | "),
  );
  check(
    "FIPS 48201 + Texas (state FIPS 48)",
    /48201/.test(await text(p, ".ends")) &&
      /Texas \(state FIPS 48\)/.test(await text(p, ".ends")),
  );
  check(
    "no CT note outside Connecticut",
    (await p.locator(".ct-note").count()) === 0,
  );
  check(
    "static HTML: one H1, 6 FAQ, 5 county cards, partial ZIPs starred",
    (await p.locator("h1").count()) === 1 &&
      (await p.locator(".faq-grid details").count()) === 6 &&
      (await p.locator(".bycounty > .card").count()) === 5 &&
      (await p.locator('.bycounty a:has-text("*")').count()) > 0,
  );
  check(
    "county cards: Harris, Los Angeles, Miami-Dade, Kings, Bergen",
    (await p.locator(".bycounty h3").allTextContents())
      .map((t) => t.replace(/\s*[\d,]+$/, ""))
      .join("|") ===
      "Harris County|Los Angeles County|Miami-Dade County|Kings County|Bergen County",
  );
  check(
    "tool note: one short line (shapes + data sources)",
    /^Shapes: Census 2020 ZCTAs, not USPS delivery areas · Data sources$/.test(
      (await text(p, "[data-tool-note]")).trim(),
    ),
  );
  check(
    "no console errors (first load)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );

  // Single-county ZIP, leading zeros, CT, PO Box.
  await lookup(p, "77002");
  check(
    "77002: whole ZIP in one county",
    /whole ZIP code is in one county/.test(await text(p, ".countybox .sub")),
  );
  check(
    "77002: one HUD bar 100.0%",
    (await bars(p, "hud")).length === 1 &&
      /100\.0%/.test(await text(p, ".shares[data-kind=hud]")),
  );
  check("URL follows (?zip=77002)", p.url().endsWith("?zip=77002"), p.url());
  await lookup(p, "02108");
  check(
    "02108 (leading zero) → Suffolk County, FIPS 25025",
    /Suffolk County/.test(await text(p, ".countybox .big")) &&
      (await p.getAttribute(".countybox", "data-fips")) === "25025",
  );
  await lookup(p, "06103");
  check(
    "CT 06103 → Capitol Planning Region (HUD)",
    /Capitol Planning Region/.test(await text(p, ".countybox .big")),
  );
  check(
    "CT 06103: land share uses Hartford County",
    (await bars(p, "land"))[0]?.[0] === "Hartford County",
  );
  check("CT note shown", /planning regions/.test(await text(p, ".ct-note")));
  await lookup(p, "77001");
  check(
    "PO Box 77001: no land share (no area)",
    /no land area/.test(await text(p, '[data-note="no-land"]')),
  );
  check(
    "PO Box 77001: HUD bar still there",
    (await bars(p, "hud")).length === 1,
  );

  // Errors.
  check(
    "4 digits → Did you mean 07708?",
    /Did you mean 07708\?/.test(await lookupError(p, "7708", /07708/)),
  );
  check(
    "6 digits → extra number",
    /extra number/.test(await lookupError(p, "770831", /extra/)),
  );
  check(
    "text → Enter a 5-digit ZIP code",
    /5-digit ZIP/.test(await lookupError(p, "Houston", /5-digit/)),
  );
  const nf = await lookupError(p, "77998", /77998/);
  check("not found → message (+ closest ZIP hint)", /77998/.test(nf), nf);
  check(
    "field marked invalid",
    (await p.getAttribute("#county-zip", "aria-invalid")) === "true",
  );

  // Right panel tabs: short, one line: "Details" | "Other ZIPs · N".
  await lookup(p, "77083");
  await toTool(p);
  const tabs = await p.$$eval("#cside-tab-details, #cside-tab-zips", (els) =>
    els.map((e) => e.textContent.replace(/\s+/g, " ").trim()),
  );
  const count = Number(
    await p.getAttribute(
      "#cside-tab-zips [data-zips-count]",
      "data-zips-count",
    ),
  );
  const oneLine = await p.$$eval("#cside-tab-details, #cside-tab-zips", (els) =>
    els.every((e) => e.getBoundingClientRect().height < 48),
  );
  check(
    "tabs: Details | Other ZIPs · N (one line each)",
    tabs[0] === "Details" &&
      tabs[1] === `Other ZIPs · ${count.toLocaleString("en-US")}` &&
      count > 100 &&
      oneLine,
    tabs.join(" / "),
  );
  const exportsOf = (sel) =>
    p.$$eval(`${sel} [data-export]`, (els) =>
      els.map((e) => e.dataset.export).join(","),
    );
  check(
    "details tab: Copy result, Map PNG, Share link",
    (await exportsOf("#cside-panel-details")) === "copy-result,png,share",
    await exportsOf("#cside-panel-details"),
  );
  const noScroll = () =>
    p.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".countytool .split-right .split-body, .countytool .side-panel:not([hidden])",
        ),
      ]
        .map((el) => el.scrollHeight - el.clientHeight)
        .reduce((a, b) => Math.max(a, b), 0),
    );
  // Also ZIPs in 3 counties (77546) and a long county name (06103, CT), 1280 + 1440 px.
  for (const w of [1280, 1440]) {
    await p.setViewportSize({ width: w, height: 1000 });
    for (const zip of ["77083", "77546", "06103"]) {
      await lookup(p, zip);
      const over = await noScroll();
      check(
        `${w}px details tab ${zip}: no inner scroll`,
        over <= 0,
        `${over}px`,
      );
    }
  }
  await p.setViewportSize({ width: 1440, height: 1000 });
  await lookup(p, "77083");
  await p.click("#cside-tab-zips");
  const chips = await p.locator("#cside-panel-zips .ziplist a").count();
  check(
    "Other ZIPs tab: the full list as chips (no “and N more”)",
    chips === count && !(await p.$("#cside-panel-zips .more-zips")),
    `${chips} of ${count}`,
  );
  check(
    "Other ZIPs tab: Excel, CSV, Copy ZIPs, Map PNG, Share link",
    (await exportsOf("#cside-panel-zips")) === "xlsx,csv,copy,png,share",
    await exportsOf("#cside-panel-zips"),
  );
  check(
    "Other ZIPs tab: no panel scroll (list scrolls)",
    (await noScroll()) <= 0,
  );
  const zcsv = await download(p, "#cside-panel-zips", "csv");
  const zlines = zcsv.buf
    .toString("utf8")
    .replace("﻿", "")
    .trim()
    .split(/\r\n/);
  check(
    "Other ZIPs CSV: one row per chip, county FIPS",
    /^areazips-zips-in-\d{5}\.csv$/.test(zcsv.name) &&
      zlines.length === count + 1 &&
      zlines[0].startsWith("ZIP code,Type,"),
    `${zcsv.name} ${zlines.length}`,
  );
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click('#cside-panel-zips [data-export="copy"]');
  await p.waitForFunction(async () =>
    /^\d{5}(, \d{5})+$/.test(await navigator.clipboard.readText()),
  );
  check("Other ZIPs: Copy ZIPs = comma list", true);
  await p.click('#cside-panel-zips a[data-zip="77005"]');
  await p.waitForSelector(box("77005"));
  check(
    "ZIP chip → looked up in place, details tab, URL follows",
    p.url().endsWith("?zip=77005") &&
      (await p.inputValue("#county-zip")) === "77005" &&
      (await p.getAttribute("#cside-tab-details", "aria-selected")) === "true",
  );
  await p.evaluate(() => navigator.clipboard.writeText(""));
  await p.click('#cside-panel-details [data-export="copy-result"]');
  await p.waitForFunction(async () =>
    (await navigator.clipboard.readText()).startsWith(
      "77005: Harris County, TX (FIPS 48201)",
    ),
  );
  check("copy result", true);
  const hrefs = await p.$$eval(".countybox .dact a", (as) =>
    as.map((a) => a.getAttribute("href")),
  );
  check(
    "links: map, radius, distance prefilled",
    hrefs[0] === "/zip-code-map/#zip=77005" &&
      /c=77005/.test(hrefs[1]) &&
      hrefs[2] === "/zip-code-distance/?from=77005",
    hrefs.join(" "),
  );
  await p.click(".countybox .dact a.btn-brand");
  await p.waitForSelector('.zcard[data-zip="77005"]');
  check("map link opens the ZIP map on 77005", true);
  check(
    "no console errors (single)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 2. ?zip= link + map click ----------
{
  const { ctx, p } = await open();
  await p.goto(`${PAGE}?zip=77546`);
  await p.waitForSelector(box("77546"));
  check(
    "?zip=77546 → Galveston County, 3 counties",
    /Galveston County/.test(await text(p, ".countybox .big")) &&
      (await bars(p, "hud")).length === 3,
  );
  check("field shows the ZIP", (await p.inputValue("#county-zip")) === "77546");
  await toTool(p);
  await p.waitForSelector(".zmap .zp-sel");
  check("map: looked-up ZIP has the yellow outline", true);
  const keys = await p.locator(".key-box li").allTextContents();
  check(
    "map key: the 3 counties",
    keys.length >= 3 && keys.some((k) => /Galveston/.test(k)),
    keys.join(","),
  );
  const at = await screenOf(p, ".zmap", TX.get("77598"));
  await p.mouse.click(...at);
  await p.waitForSelector(
    ".countybox[data-zip]:not([data-zip='77546'])[data-status=ready]",
  );
  const picked = await p.getAttribute(".countybox", "data-zip");
  check(
    "map click on a ZIP → that ZIP is looked up",
    /^77\d{3}$/.test(picked) && picked !== "77546",
    picked,
  );
  check(
    "no console errors (link)",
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
    (await p.getAttribute("#cmode-tab-bulk", "aria-selected")) === "true",
  );
  check(
    "bulk example: 5 found, 1 not found (99999)",
    (await p.getAttribute(".bulk-out", "data-rows")) === "5" &&
      (await p.getAttribute(".bulk-out", "data-missing")) === "1",
  );
  check(
    "not-found row in place",
    /Not found/.test(await text(p, 'tr.bad[data-zip="99999"]')),
  );
  check(
    "CT row: FIPS 09110",
    (await p.getAttribute('tr[data-zip="06103"]', "data-fips")) === "09110",
  );
  const heads = () =>
    p.$$eval(".bulk-out thead th", (els) =>
      els.map((e) => e.textContent.trim()).join(","),
    );
  check(
    "bulk table default columns: ZIP, County, Share",
    (await heads()) === "ZIP,County,Share",
    await heads(),
  );
  check(
    "split row: share shown, other counties hidden by default",
    /61\.7%/.test(await text(p, 'tr[data-zip="77083"]')) &&
      !/Fort Bend/.test(await text(p, 'tr[data-zip="77083"]')),
  );
  await p.click(".bulk-out .cols-menu > button");
  await p.check('.bulk-out [data-col="others"]');
  check(
    "Columns menu: Other counties on → shown",
    /Fort Bend County \(38\.3%\)/.test(await text(p, 'tr[data-zip="77083"]')),
  );
  await p.reload();
  await p.waitForSelector('.bulk-out[data-status="ready"]');
  check(
    "Columns choice remembered after reload (localStorage)",
    (await heads()) === "ZIP,County,Share,Other counties",
    await heads(),
  );
  await p.click(".bulk-out .cols-menu > button");
  await p.uncheck('.bulk-out [data-col="others"]');
  await p.click(".bulk-out .cols-menu > button");
  const panelW = await p.$eval(".countytool .side", (e) => e.clientWidth);
  await p.click(".bulk-out .cols-menu > button");
  for (const c of ["city", "fips", "others"])
    await p.check(`.bulk-out [data-col="${c}"]`);
  await p.click(".bulk-out .cols-menu > button"); // close the menu
  const wide = await p.$eval(".bulk-out", (out) => {
    const wrap = out.querySelector(".tbl-wrap");
    const lineH = parseFloat(
      getComputedStyle(wrap.querySelector("td")).lineHeight,
    );
    // Every cell but "Other counties" on one line (no "Los / Angeles / County").
    const oneLine = [
      ...out.querySelectorAll("tbody tr:not(.bad) td:not(.others)"),
    ].every((td) => td.getBoundingClientRect().height < lineH * 2);
    const others = [...out.querySelectorAll("td.others > span")].every(
      (s) => s.getBoundingClientRect().height <= lineH * 2 + 1,
    );
    wrap.scrollLeft = wrap.scrollWidth;
    const first = out
      .querySelector("tbody td:first-child")
      .getBoundingClientRect();
    const box = wrap.getBoundingClientRect();
    return {
      oneLine,
      others,
      scrolls: wrap.scrollWidth > wrap.clientWidth,
      sticky: Math.abs(first.left - box.left) < 2,
    };
  });
  check(
    "all columns on: panel same width, cells one line, Other counties max 2 lines, sideways scroll with ZIP column fixed",
    (await p.$eval(".countytool .side", (e) => e.clientWidth)) === panelW &&
      wide.oneLine &&
      wide.others &&
      wide.scrolls &&
      wide.sticky,
    JSON.stringify(wide),
  );
  await p
    .locator(".countytool .side")
    .screenshot({ path: "shot-county-bulk-all-columns-scrolled.png" });
  await p.$eval(".bulk-out .tbl-wrap", (w) => (w.scrollLeft = 0));
  await p
    .locator(".countytool .side")
    .screenshot({ path: "shot-county-bulk-all-columns-start.png" });
  await p.click(".bulk-out .cols-menu > button");
  for (const c of ["city", "fips", "others"])
    await p.uncheck(`.bulk-out [data-col="${c}"]`);
  await p.click(".bulk-out .cols-menu > button");
  const run = async (value, rows) => {
    await p.fill("#county-bulk", value);
    await p.click('button:has-text("Look up all")');
    await p.waitForFunction((n) => {
      const o = document.querySelector(".bulk-out");
      return (
        o.dataset.status === "ready" &&
        Number(o.dataset.rows) + Number(o.dataset.missing) === n
      );
    }, rows);
  };
  await run("77002, abc; 1234\t77083 77083", 2);
  check(
    "invalid pieces listed, duplicates once",
    (await p.getAttribute(".bulk-out", "data-invalid")) === "2" &&
      /abc, 1234/.test(await text(p, ".bulk-invalid")),
    await text(p, ".bulk-invalid"),
  );
  // 1,000 ZIPs incl. leading zeros (02108) and a leading-zero FIPS (90210 → 06037).
  const list = ["02108", "90210", ...[...TX.keys()].slice(0, 998)];
  const t0 = Date.now();
  await run(list.join("\n"), 1000);
  check(
    "1,000 ZIPs → 1,000 rows",
    (await p.getAttribute(".bulk-out", "data-rows")) === "1000",
    `${Date.now() - t0} ms`,
  );
  check(
    "table shows 300 rows + “Show more”",
    (await p.locator(".bulk-out tbody tr").count()) === 300 &&
      (await p.locator(".more-btn").count()) === 1,
  );
  const csv = await download(p, TOOL, "csv");
  const lines = csv.buf.toString("utf8").replace("﻿", "").trim().split(/\r\n/);
  check("CSV: file name", csv.name === "areazips-county-by-zip.csv", csv.name);
  check(
    "CSV: header",
    lines[0] ===
      "ZIP code,City,State,County,County FIPS,Address share %,Other counties",
    lines[0],
  );
  check(
    "CSV: leading zeros kept (02108, 06037)",
    lines[1].startsWith("02108,") &&
      /,06037,/.test(lines[2]) &&
      lines.length === 1001,
    lines[2],
  );
  const x = await download(p, TOOL, "xlsx");
  const a = excelColumnTypes(x.buf, "A");
  const e = excelColumnTypes(x.buf, "E");
  check(
    "Excel: ZIP and FIPS columns are text",
    a.types.length === 1001 &&
      a.types.every((t) => t === "s") &&
      e.types.every((t) => t === "s"),
    `${a.types.length} ${e.types.length}`,
  );
  check("Excel: 06037 stays 06037", a.strings.includes(">06037<"));
  check("Excel: About sheet", a.about);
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
      tsv[1].startsWith("02108\t"),
  );
  await run([...list, "77083"].join("\n"), 1000);
  check(
    "1,001 ZIPs → only the first 1,000 + note",
    /only the first 1,000 ZIP codes/.test(await text(p, ".bulk-sum")),
  );
  await toTool(p);
  check(
    "bulk map: points colored by county",
    (await p.locator(".zmap circle").count()) > 100,
  );
  check(
    "no console errors (bulk)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- 3b. Bulk across the US: map fits all, table fits, data error ----------
for (const w of [1280, 1440]) {
  const { p, ctx } = await open({ viewport: { width: w, height: 900 } });
  await p.goto(`${PAGE}#bulk`);
  await p.waitForSelector('.bulk-out[data-status="ready"]');
  await p.fill(
    "#county-bulk",
    ["77002", "77083", "02108", "06103", "90210"].join("\n"),
  );
  await p.click('button:has-text("Look up all")');
  await p.waitForFunction(
    () => document.querySelector(".bulk-out")?.dataset.rows === "5",
  );
  await toTool(p);
  await p.waitForTimeout(800);
  const gap = await pointsGap(p);
  check(
    `${w}px bulk map: LA and Boston fully inside, with room (gap ${gap}px ≥ 30)`,
    gap >= 30,
  );
  const scroll = await sideScroll(p, ".bulk-out .tbl-wrap");
  check(`${w}px bulk table: no sideways scroll`, scroll <= 0, `${scroll}px`);
  // A data file that fails: the error shows in the result panel.
  await p.route("**/data/us/zips/hi.json", (r) => r.abort());
  await p.fill("#county-bulk", "96813");
  await p.click('button:has-text("Look up all")');
  await p.waitForSelector('.bulk-out[data-status="error"] .bulk-error');
  check(
    `${w}px bulk data error: shown in the result panel, old table marked`,
    /previous list/.test(await text(p, ".bulk-error")) &&
      (await p.locator(".bulk-out tbody tr").count()) === 5,
  );
  await ctx.close();
}

// ---------- 4. Both maps: camera, buttons never change the result ----------
{
  const { ctx, p } = await open();
  await p.goto(PAGE);
  await p.waitForSelector(box("77083"));
  await toTool(p);
  await p.waitForSelector(".zmap path.zp");
  await p.waitForSelector(".zmap path.ol");
  check(
    "SVG map: US state outlines as background (51)",
    (await p.locator(".zmap path.ol").count()) === 51,
  );
  await settled(p, ".zmap");
  const same = async (what) => {
    await p.waitForTimeout(300);
    check(
      `${what}: result unchanged`,
      (await p.getAttribute(".countybox", "data-zip")) === "77083",
    );
  };
  for (const map of ["svg", "street"]) {
    if (map === "street") {
      const svgZoom = Number(await p.getAttribute(".zmap", "data-zoom"));
      await streetOn(p);
      const stZoom = Number(await p.getAttribute(".street-map", "data-zoom"));
      check(
        "street map opens at the same camera",
        Math.abs(stZoom - svgZoom) < 0.3,
        `${svgZoom} → ${stZoom}`,
      );
      await same("[street] Street map button");
      await p.waitForTimeout(800);
      const pt = await screenOf(p, ".street-map", TX.get("77083"));
      await p.mouse.move(...pt);
      await p.waitForSelector(".tip:not([hidden])");
      check("street map: hover tooltip", /77083/.test(await text(p, ".tip")));
      await p.screenshot({ path: "county-street.png" });
    }
    for (const label of ["Zoom in", "Zoom out", "Show the county"]) {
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
    Math.abs(back - stZoom) < 0.3,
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
  const { ctx, p } = await open();
  await p.goto(PAGE);
  await p.waitForSelector(box("77083"));
  await p.evaluate(() => localStorage.removeItem("az-panels-county-tool"));
  await checkPanels(p, TOOL);
  check(
    "result still there after panels",
    (await p.locator(box("77083")).count()) === 1,
  );
  await ctx.close();
}

// ---------- 6. County cards: balanced rows (never one card alone) ----------
for (const [w, rows] of [
  [1440, "3,2"],
  [1280, "3,2"],
  [768, "2,2,1"],
  [390, "1,1,1,1,1"],
]) {
  const { ctx, p } = await open({ viewport: { width: w, height: 900 } });
  await p.goto(PAGE);
  const tops = await p.$$eval(".bycounty > .card", (cs) =>
    cs.map((c) => Math.round(c.getBoundingClientRect().top)),
  );
  const perRow = [...new Set(tops)].map(
    (t) => tops.filter((x) => x === t).length,
  );
  check(
    `${w}px: county cards in rows ${rows}`,
    perRow.join(",") === rows,
    perRow.join(","),
  );
  await ctx.close();
}

// ---------- 7. Widths + themes ----------
await checkWidths("county", PAGE, box("77083"));

await browser.close();
process.exit(failCount() ? 1 : 0);
