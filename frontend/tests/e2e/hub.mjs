// Hub /zip-codes/: static HTML (H1, 51 states A–Z, FAQ, breadcrumb schema),
// tile map (5 live links, others not links), search → ZIP code map (#zip= / #q=),
// error for a bad ZIP, city pills, 360 / 1440 light + dark, no console errors.
import { BASE, browser, check, failCount, open } from "./helpers.mjs";

const PAGE = `${BASE}zip-codes/`;

// Static HTML: what bots and AI search read without JavaScript.
const html = await (await fetch(PAGE)).text();
check("one h1", (html.match(/<h1[\s>]/g) ?? []).length === 1);
check(
  "state list has 51 states in the HTML (5 live links + the rest as text)",
  (html.match(/data-state="/g) ?? []).length === 51,
);
check(
  "live states first, with their total",
  /Ready now: 5 states with [\d,]+ ZIP codes in all/.test(html) &&
    html.indexOf('class="state-cards"') < html.indexOf('class="tiles'),
);
check(
  "live states as the ZIP code map's state cards (5)",
  (html.split('class="state-cards"')[1] ?? "")
    .split("</div>")[0]
    .match(/class="card"/g)?.length === 5,
);
const citiesSec =
  html.split("</section>").find((s) => s.includes('id="hub-cities"')) ?? "";
check(
  "cities section: no h3 under its h2 (no repeated title)",
  citiesSec.includes("<h2") && !citiesSec.includes("<h3"),
);
check(
  "FAQ answers carry the data's ZIP count",
  html.includes("40,977 ZIP codes"),
);
check("BreadcrumbList schema", html.includes('"BreadcrumbList"'));
check(
  "canonical with trailing slash",
  html.includes('rel="canonical" href="https://areazips.com/zip-codes/"'),
);

const { p } = await open();
await p.goto(PAGE);
const live = await p.$$eval(".tiles a.t", (a) =>
  a.map((x) => x.getAttribute("href")).sort(),
);
check(
  "tile map: the 5 launch states are links",
  JSON.stringify(live) ===
    JSON.stringify([
      "/zip-codes/ca/",
      "/zip-codes/fl/",
      "/zip-codes/nj/",
      "/zip-codes/ny/",
      "/zip-codes/tx/",
    ]),
  live.join(" "),
);
check(
  "tile map: other states are not links ('coming soon')",
  (await p.locator(".tiles span.t").count()) === 46,
);
check(
  "city pills link the 15 city pages",
  (await p.locator(".cities a[href^='/zip-codes/']").count()) === 15,
);

await p.fill("#hub-q", "7700");
await p.click('button[aria-label="Find on the map"]');
check(
  "4 digits: error under the box, no navigation",
  (await p.textContent("#hub-q-err"))?.includes("0") && p.url() === PAGE,
);
await p.fill("#hub-q", "77002");
await p.click('button[aria-label="Find on the map"]');
await p.waitForURL(/zip-code-map\/#zip=77002/);
await p.waitForSelector('.side[data-status="ready"][data-state="tx"]');
check("ZIP search opens the map at #zip=77002", true);
await p.goto(PAGE);
await p.fill("#hub-q", "Pasadena, TX");
await p.press("#hub-q", "Enter");
await p.waitForURL(/zip-code-map\/#q=Pasadena%2C%20TX/);
await p.waitForSelector('.side[data-status="ready"][data-state="tx"]');
check("city search opens the map at #q=", true);
check("no console errors", p.errors.length === 0, p.errors.join(" | "));

// No tool on the hub: widths checked here (checkWidths scrolls to a tool).
for (const scheme of ["light", "dark"])
  for (const width of [360, 1440]) {
    const { ctx, p: q } = await open({
      viewport: { width, height: 900 },
      colorScheme: scheme,
    });
    await q.goto(PAGE);
    await q.waitForSelector(".state-cards");
    const sw = await q.evaluate(() => document.documentElement.scrollWidth);
    check(`${scheme} ${width}px: no sideways scroll`, sw <= width, String(sw));
    check(`${scheme} ${width}px: no console errors`, q.errors.length === 0);
    await q.screenshot({ path: `hub-${scheme}-${width}.png`, fullPage: true });
    await ctx.close();
  }
await browser.close();
process.exit(failCount() ? 1 : 0);
