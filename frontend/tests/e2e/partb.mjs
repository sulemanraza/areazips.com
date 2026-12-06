// Part B browser checks: 3 fixes, every export button, street map. Waits on data-status, no fixed sleeps.
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../package.json", import.meta.url));
const { unzipSync, strFromU8 } = require("fflate");

const BASE = process.env.BASE ?? "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  acceptDownloads: true,
});
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], {
  origin: BASE,
});
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
const requests = [];
page.on("request", (r) => requests.push(r.url()));

const ready = () => page.waitForSelector('.results[data-status="ready"]');
async function search(query, hash) {
  await page.goto(`${BASE}#${hash ?? `c=${query}&r=5,10&u=mi&m=center`}`);
  await page.reload();
  await ready();
}

// ---------- first load: nothing heavy ----------
await page.goto(BASE);
await ready();
const heavy = () =>
  requests.filter((u) => /openfreemap|maplibre-gl-worker/.test(u));
check("first load: no MapLibre / tiles requested", heavy().length === 0);

// ---------- fix 2: table fits at desktop widths ----------
for (const [w, q] of [
  [1280, "77002"],
  [1280, "10001"],
  [1280, "02108"],
  [1366, "90012"],
  [1440, "60601"],
  [1920, "94103"],
]) {
  await page.setViewportSize({ width: w, height: 900 });
  await search(q);
  const m = await page.evaluate(() => {
    const box = document.querySelector(".tbl-wrap");
    const th = [...document.querySelectorAll(".tbl-wrap th")].at(-1);
    const b = box.getBoundingClientRect();
    const t = th.getBoundingClientRect();
    return {
      sw: box.scrollWidth,
      cw: box.clientWidth,
      stateRight: t.right,
      boxRight: b.right,
      label: th.textContent,
    };
  });
  check(
    `fix2 ${w}px ${q}: no sideways scroll, STATE visible`,
    m.sw <= m.cw && m.stateRight <= m.boxRight + 0.5 && /state/i.test(m.label),
    JSON.stringify(m),
  );
}
await page.setViewportSize({ width: 375, height: 800 });
await search("77002");
const phone = await page.evaluate(() => ({
  page: document.documentElement.scrollWidth,
  vw: innerWidth,
}));
check(
  "fix2 375px: no page scroll (table may scroll inside)",
  phone.page <= phone.vw,
  JSON.stringify(phone),
);
await page.setViewportSize({ width: 1440, height: 1000 });

// ---------- fix 1: labels do not overlap ----------
await search("77002");
const zoomIn = page.getByRole("button", { name: "Zoom in" });
async function labelStats() {
  return page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".zmap .lbls text")].map((t) =>
      t.getBoundingClientRect(),
    );
    let overlaps = 0;
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i],
          b = boxes[j];
        if (
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1
        )
          overlaps++;
      }
    return { count: boxes.length, overlaps };
  });
}
const viewBox = () => page.getAttribute(".zmap", "viewBox");
async function zoomOnce() {
  const before = await viewBox();
  await zoomIn.click();
  await page.waitForFunction(
    (b) => document.querySelector(".zmap").getAttribute("viewBox") !== b,
    before,
  );
  // wait until the 250 ms animation stops (viewBox stable for 2 frames)
  await page.waitForFunction(
    () =>
      new Promise((r) => {
        const v = document.querySelector(".zmap").getAttribute("viewBox");
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            r(document.querySelector(".zmap").getAttribute("viewBox") === v),
          ),
        );
      }),
  );
}
for (let i = 0; i < 2; i++) await zoomOnce();
const mid = await labelStats();
for (let i = 0; i < 4; i++) await zoomOnce();
const deep = await labelStats();
check(
  "fix1: labels shown when zoomed, no overlaps",
  mid.count > 0 && mid.overlaps === 0,
  JSON.stringify(mid),
);
check(
  "fix1: zoomed further, still no overlaps",
  deep.overlaps === 0,
  JSON.stringify(deep),
);
await page.screenshot({
  path: "labels-77002.png",
  clip: await page.locator(".mapbox").boundingBox(),
});

// ---------- fix 3: PO tab note ----------
await page.getByRole("tab", { name: /PO Box/ }).click();
const note = await page.locator(".tab-note").textContent();
check("fix3: PO tab note", /no area/.test(note) && /approximate/.test(note));
await page.getByRole("tab", { name: /Area ZIPs/ }).click();
const faq = await page.locator("#faq").textContent();
check(
  "fix3: FAQ explains approximate PO Box location",
  /approximate \(often the post office or city center\)/.test(faq),
);

// ---------- exports (Boston: leading zero ZIPs) ----------
await search("02108");
const areaCount = Number(
  (await page.locator('[role="tab"] .count').first().textContent()).replace(
    /,/g,
    "",
  ),
);
await page.locator('.tbl-wrap tbody input[type="checkbox"]').first().uncheck(); // exclude the nearest ZIP
const excludedZip = (
  await page.locator(".tbl-wrap tbody tr.off .zip-btn").first().textContent()
).trim();
const done = (kind) =>
  page.waitForSelector(`.exports-box[data-status="done"][data-kind="${kind}"]`);

async function download(kind) {
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page
      .click(`[data-export="${kind}"]`)
      .then(
        () =>
          kind === "png" &&
          page.click(".png-pop:popover-open [data-png-download]"),
      ),
  ]);
  await done(kind);
  const path = await dl.path();
  return { name: dl.suggestedFilename(), buf: await readFile(path) };
}
async function copied(kind) {
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await page.click(`[data-export="${kind}"]`);
  await done(kind);
  return page.evaluate(() => navigator.clipboard.readText());
}

const xlsxBefore = requests.filter((u) => /\.js/.test(u)).length;
const x = await download("xlsx");
const files = unzipSync(new Uint8Array(x.buf));
const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
const strings = files["xl/sharedStrings.xml"]
  ? strFromU8(files["xl/sharedStrings.xml"])
  : "";
const a2 = sheet.match(/<c r="A2"[^>]*>.*?<\/c>/)?.[0] ?? "";
check("Excel: file name", x.name === "areazips-02108-10mi.xlsx", x.name);
check("Excel: A2 is a text cell", /t="(s|inlineStr|str)"/.test(a2), a2);
check(
  "Excel: leading zero ZIPs stored as text",
  /<t[^>]*>02\d{3}<\/t>/.test(strings + sheet),
);
const sst = [...strings.matchAll(/<si>.*?<t[^>]*>(.*?)<\/t>.*?<\/si>/g)].map(
  (m) => m[1],
);
const colA = [
  ...sheet.matchAll(/<c r="A(\d+)"[^>]*t="s"[^>]*><v>(\d+)<\/v>/g),
].map((m) => sst[Number(m[2])]);
check(
  "Excel: excluded ZIP left out of column A",
  colA.length === areaCount && !colA.includes(excludedZip),
  `${colA.length} cells, excluded ${excludedZip}`,
);
check("Excel: About sheet", Boolean(files["xl/worksheets/sheet2.xml"]));
check(
  "Excel: library loaded only on click",
  requests.filter((u) => /\.js/.test(u)).length > xlsxBefore,
);

const csv = await download("csv");
const csvText = csv.buf.toString("utf8");
const csvLines = csvText.trim().split("\r\n");
check("CSV: BOM + header", csvText.startsWith("\uFEFFZIP code,"));
check(
  "CSV: rows = included area ZIPs",
  csvLines.length - 1 === areaCount - 1,
  `${csvLines.length - 1} vs ${areaCount - 1}`,
);
check("CSV: leading zeros kept", /^02\d{3},/.test(csvLines[1]), csvLines[1]);

const comma = await copied("comma");
check(
  "Copy comma",
  /^02\d{3}(, \d{5})+$/.test(comma) && !comma.includes(excludedZip),
  comma.slice(0, 40),
);
const lines = await copied("lines");
check(
  "Copy lines",
  lines.split("\n").length === areaCount - 1,
  String(lines.split("\n").length),
);
const g = await copied("google-ads");
check(
  "Google Ads: 'ZIP, Massachusetts' per line",
  /^02\d{3}, Massachusetts$/m.test(g) && !/,\s*$/.test(g),
  g.split("\n")[0],
);
const meta = await copied("meta-ads");
check(
  "Meta Ads: plain ZIP per line",
  /^02\d{3}$/m.test(meta),
  meta.split("\n")[0],
);

// PO tab: ads still area-only; files use the PO rows
await page.getByRole("tab", { name: /PO Box/ }).click();
const poZips = await page.locator(".tbl-wrap tbody .zip-btn").allTextContents();
const g2 = await copied("google-ads");
check(
  "Ads never include PO Box ZIPs",
  poZips.length > 0 && poZips.every((z) => !g2.includes(z.trim())),
  `${poZips.length} PO`,
);
const poCsv = await download("csv");
check(
  "CSV on PO tab = PO rows",
  poCsv.name.endsWith("-po-box.csv") &&
    poCsv.buf.toString().trim().split("\r\n").length - 1 === poZips.length,
);
await page.getByRole("tab", { name: /Area ZIPs/ }).click();

const kml = await download("kml");
const kmlText = kml.buf.toString();
check(
  "KML: valid start, placemarks",
  kmlText.startsWith("<?xml") &&
    (kmlText.match(/<Placemark>/g) ?? []).length === areaCount - 1,
);
const geo = await download("geojson");
const gj = JSON.parse(geo.buf.toString());
check(
  "GeoJSON: features with string ZIPs",
  gj.type === "FeatureCollection" &&
    gj.features.length === areaCount - 1 &&
    typeof gj.features[0].properties.zip === "string",
);

const png = await download("png");
const sig = png.buf.subarray(1, 4).toString();
const pw = png.buf.readUInt32BE(16),
  ph = png.buf.readUInt32BE(20);
check(
  "PNG: real image, 2× the map width",
  sig === "PNG" &&
    pw ===
      Math.min(
        2400,
        Math.round(
          2 *
            (await page.evaluate(
              () =>
                document.querySelector(".zmap").getBoundingClientRect().width,
            )),
        ),
      ) &&
    ph > 600,
  `${pw}x${ph}`,
);
await (await import("node:fs/promises")).writeFile("export-map.png", png.buf);

await page.click('[data-export="share"]');
const share = await page.evaluate(() => navigator.clipboard.readText());
check("Share link copied", share.includes("#c=02108"));

// ---------- street map ----------
check("before click: no MapLibre yet", heavy().length === 0);
await page.click("[data-street]");
await page.waitForSelector('.street-map[data-status="ready"]', {
  timeout: 30000,
});
const attrib = await page.locator(".maplibregl-ctrl-attrib").textContent();
check(
  "Street map: loads after click with OpenFreeMap + OSM credit",
  /OpenFreeMap/.test(attrib) && /OpenStreetMap/.test(attrib),
  attrib.trim(),
);
check(
  "Street map: worker from our own domain",
  requests.some(
    (u) => u.startsWith(BASE) && u.includes("/js/vendor/maplibre-gl-worker-"),
  ),
);
await page.screenshot({
  path: "street-map.png",
  clip: await page.locator(".mapbox").boundingBox(),
});
await page.click("[data-street]");
check(
  "Street map off: SVG controls back",
  await page.getByRole("button", { name: "Zoom in" }).isVisible(),
);

// dark theme quick look of export bar
await page.evaluate(() =>
  document.documentElement.setAttribute("data-theme", "dark"),
);
await page.screenshot({
  path: "exports-dark.png",
  clip: await page.locator(".results").boundingBox(),
});

check("no console errors", errors.length === 0, errors.join(" | "));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
