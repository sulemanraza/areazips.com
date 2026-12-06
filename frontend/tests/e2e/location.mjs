// State + city pages (/zip-codes/{st}/, /zip-codes/{st}/{city}/): static HTML
// (H1, answer box, 6 facts, ≥100 rows, FAQ + FAQPage, BreadcrumbList,
// canonical), full list after load, filters (search, type, county / borough)
// with map + stats following, sort, Columns menu, county card links (#zip=,
// #c=), map click → details, only the needed data files, exports (Excel ZIP as
// text, CSV, copy, PNG, share link with filters), panels, CTA, 360 / 1440
// light + dark, no console errors. TX, NJ, NYC, Chicago, Houston.
import {
  BASE,
  browser,
  check,
  checkWidths,
  download,
  excelColumnTypes,
  failCount,
  open,
  screenOf,
  toTool,
  zipPoints,
} from "./helpers.mjs";

const TOOL = ".loctool";
const READY = '.loclist[data-status="ready"]';
const count = (p) => p.getAttribute(".loclist", "data-rows").then(Number);
const stat = (p, label) =>
  p.textContent(`[data-stat="${label}"] .val`).then((t) => (t ?? "").trim());

/** The static HTML of a page (no JavaScript). */
async function staticChecks(path, name, zips) {
  const html = await (await fetch(BASE + path)).text();
  const rows = (html.match(/<tr data-zip=/g) ?? []).length;
  check(`${name}: one h1`, (html.match(/<h1[\s>]/g) ?? []).length === 1);
  check(`${name}: answer box in HTML`, html.includes("data-answer"));
  check(
    `${name}: 6 facts in HTML`,
    (html.match(/<dl class="facts">(.*?)<\/dl>/s)?.[1].match(/<dt>/g) ?? [])
      .length === 6,
  );
  check(
    `${name}: first ${Math.min(100, zips)} list rows in HTML`,
    rows === Math.min(100, zips),
    String(rows),
  );
  check(
    `${name}: FAQPage + BreadcrumbList schema`,
    html.includes('"FAQPage"') && html.includes('"BreadcrumbList"'),
  );
  check(
    `${name}: canonical`,
    html.includes(`rel="canonical" href="https://areazips.com/${path}"`),
  );
  check(
    `${name}: ZIP count in the answer box`,
    html.includes(`${zips.toLocaleString("en-US")} ZIP codes</b>`),
  );
  return html;
}

/** Open a page and wait for the full list. */
async function load(path, opts) {
  const { ctx, p } = await open(opts);
  await p.goto(BASE + path);
  await p.waitForSelector(READY);
  return { ctx, p };
}

// ---------- Texas: big state ----------
const txHtml = await staticChecks("zip-codes/tx/", "TX", 2600);
check("TX: HTML under 400 KB", txHtml.length < 400_000, String(txHtml.length));
{
  const { ctx, p } = await load("zip-codes/tx/");
  check("TX: full list 2,600 after load", (await count(p)) === 2600);
  check("TX: stats ZIPs", (await stat(p, "ZIP codes")) === "2,600");
  check(
    "TX: stats area / PO",
    (await stat(p, "Area / PO Box")) === "1,990 / 610",
  );
  check("TX: stats land unit", (await stat(p, "Land area")).endsWith("sq mi"));
  await p.click('label:has-text("PO Box") >> nth=0');
  await p.waitForFunction(
    () => document.querySelector(".loclist")?.dataset.rows === "610",
  );
  check("TX: PO Box filter = 610", true);
  check("TX: stats follow the filter", (await stat(p, "ZIPs shown")) === "610");
  await p.click('label:has-text("All") >> nth=0');
  await p.selectOption("#loc-county", "48201");
  check("TX: Harris County filter = 229", (await count(p)) === 229);
  check("TX: hash keeps the filter", p.url().endsWith("#c=48201"));
  await toTool(p);
  await p.waitForSelector(".zmap path.zp.on", { timeout: 30000 });
  const offCount = await p.locator(".zmap .zp.on.off").count();
  check(
    "TX: map greys out ZIPs not in the list",
    offCount > 1000,
    String(offCount),
  );
  await p.fill("#loc-q", "katy");
  const katy = await count(p);
  check("TX: search + county filter", katy > 0 && katy < 10, String(katy));
  await p.click('button:has-text("Clear filters")');
  check("TX: clear filters", (await count(p)) === 2600);
  // Sort by people, highest first.
  await p.click('th button:has-text("People")');
  const first = await p.getAttribute(".loclist tbody tr", "data-zip");
  check("TX: sort by people (highest first) = 77494", first === "77494", first);
  await p.click(".all-places summary");
  await p.waitForFunction(() =>
    document.querySelector(".place-text")?.textContent?.includes("("),
  );
  const placesText = await p.textContent(".place-text");
  check(
    "TX: 'All places' list loads when opened (1,421 more)",
    placesText.split(" · ").length === 1469 - 48,
    String(placesText.split(" · ").length),
  );
  // Data files: only Texas files.
  const data = p.requests.filter((u) => u.includes("/data/us/"));
  const other = data.filter(
    (u) =>
      /\/(zips|shapes|county|neighbors)\//.test(u) && !/\/tx\.json/.test(u),
  );
  check("TX: loads only Texas data files", other.length === 0, other.join(" "));
  check("TX: no console errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// ---------- New Jersey ----------
await staticChecks("zip-codes/nj/", "NJ", 723);
{
  const { ctx, p } = await load("zip-codes/nj/");
  check("NJ: 723 ZIPs", (await count(p)) === 723);
  check(
    "NJ: 21 counties in the filter",
    (await p.locator("#loc-county option").count()) === 22,
  );
  check(
    "NJ: miles from Newark column",
    (await p.getAttribute('th[title^="Miles from"]', "title")) ===
      "Miles from Newark",
  );
  await ctx.close();
}

// ---------- New York City: boroughs ----------
await staticChecks("zip-codes/ny/new-york/", "NYC", 311);
{
  const { ctx, p } = await load("zip-codes/ny/new-york/#c=36061");
  check(
    "NYC: borough filter label",
    (await p.textContent('label[for="loc-county"]')) === "Borough",
  );
  check(
    "NYC: 5 boroughs",
    (await p.locator("#loc-county option").count()) === 6,
  );
  check("NYC: #c= link opens Manhattan = 146", (await count(p)) === 146);
  check("NYC: downtown ZIP 10007", (await stat(p, "Downtown ZIP")) === "10007");
  await ctx.close();
}

// ---------- Chicago: manual center ----------
{
  const html = await staticChecks("zip-codes/il/chicago/", "Chicago", 84);
  check(
    "Chicago: CTA radius link from State & Madison",
    html.includes("41.8819%2C%20-87.6278"),
  );
  check(
    "Chicago: downtown ZIP 60602 in the FAQ",
    html.includes("60602 is the residential area ZIP"),
  );
}

// ---------- Houston: details, exports, panels ----------
await staticChecks("zip-codes/tx/houston/", "Houston", 178);
{
  const { ctx, p } = await load("zip-codes/tx/houston/");
  check("Houston: 178 ZIPs", (await count(p)) === 178);
  // County card chip → the tool shows that ZIP's details.
  await p.click('.bycounty a[href="#zip=77002"]');
  await p.waitForSelector('.zcard[data-zip="77002"]');
  check("Houston: county card chip opens the ZIP's details", true);
  check("Houston: hash = #zip=77002", p.url().endsWith("#zip=77002"));
  await p.click("#loc-tab-list");
  // Map click → details (a shape of the SVG map).
  await toTool(p);
  await p.waitForSelector('.zmap path.zp.on[data-z="77007"]', {
    timeout: 30000,
  });
  const [x, y] = await screenOf(
    p,
    ".zmap",
    (await zipPoints("tx")).get("77007"),
  );
  await p.mouse.click(x, y);
  await p.waitForSelector('.zcard[data-zip="77007"]');
  check("Houston: map click opens details", true);
  await p.click("#loc-tab-list");
  // Columns menu: City column on, then off again.
  await p.click(".cols-menu summary");
  await p.check('input[data-col="city"]');
  check(
    "Houston: Columns menu adds City",
    (await p.locator('.loclist th:has-text("City")').count()) === 1,
  );
  await p.uncheck('input[data-col="city"]');
  await p.click(".cols-menu summary");
  // Exports.
  const xls = await download(p, TOOL, "xlsx");
  const xt = excelColumnTypes(xls.buf, "A");
  check(
    "Houston: Excel file name",
    xls.name === "areazips-tx-houston-zip-codes.xlsx",
    xls.name,
  );
  check(
    "Houston: Excel ZIPs are text, 178 rows + About",
    xt.types.length === 179 && xt.types.every((t) => t === "s") && xt.about,
  );
  const csv = (await download(p, TOOL, "csv")).buf.toString();
  check(
    "Houston: CSV 178 rows + header",
    csv.trim().split(/\r?\n/).length === 179,
  );
  await p.click(`${TOOL} [data-export="copy"]`);
  await p.waitForSelector(
    `${TOOL} .exports-box[data-status="done"][data-kind="copy"]`,
  );
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  check(
    "Houston: copy ZIPs",
    clip.startsWith("77001, 77002"),
    clip.slice(0, 20),
  );
  const png = await download(p, TOOL, "png");
  check(
    "Houston: map PNG",
    png.name.endsWith("-map.png") && png.buf.length > 20000,
  );
  await p.selectOption("#loc-county", "48157");
  await p.click(`${TOOL} [data-export="share"]`);
  await p.waitForSelector(
    `${TOOL} .exports-box[data-status="done"][data-kind="share"]`,
  );
  const link = await p.evaluate(() => navigator.clipboard.readText());
  check(
    "Houston: share link keeps the filter",
    link.includes("/zip-codes/tx/houston/#c=48157"),
    link,
  );
  // Panels: hide both, the map widens, the page does not move.
  await toTool(p);
  const y0 = await p.evaluate(() => scrollY);
  const w0 = await p.$eval(".mapbox", (e) => e.getBoundingClientRect().width);
  await p.click('button[aria-label="Hide filters"]');
  await p.click('button[aria-label="Hide list"]');
  await p.waitForTimeout(700);
  const w1 = await p.$eval(".mapbox", (e) => e.getBoundingClientRect().width);
  check(
    "Houston: hiding panels widens the map",
    w1 > w0 + 500,
    `${w0} → ${w1}`,
  );
  check(
    "Houston: panels never move the page",
    Math.abs((await p.evaluate(() => scrollY)) - y0) < 2,
  );
  check(
    "Houston: CTA = radius tool at the city center",
    (await p.getAttribute("#cta ~ a, .cta a", "href"))?.includes("29.7633"),
  );
  check(
    "Houston: no console errors",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await checkWidths("loc-tx", `${BASE}zip-codes/tx/`, READY);
await checkWidths("loc-houston", `${BASE}zip-codes/tx/houston/`, READY);
await browser.close();
process.exit(failCount() ? 1 : 0);
