// One export bar on all 4 tools: the same buttons in the same order (only
// the ones that make sense per tool), same look (Excel amber, rest plain),
// share links that bring a bulk list back. Screenshots of every bar.
import { BASE, browser, check, failCount, open, toTool } from "./helpers.mjs";

const actions = (p, scope) =>
  p.$$eval(`${scope} .exports-box [data-export]`, (els) =>
    els.map((e) => e.dataset.export).join(","),
  );
/** Excel amber, every other button the plain style. */
const sameLook = (p, scope) =>
  p.$$eval(`${scope} .exports-box [data-export]`, (els) =>
    els.every((e) =>
      e.dataset.export === "xlsx"
        ? e.className === "btn btn-amber"
        : e.className === "btn",
    ),
  );

async function expectBar(p, name, scope, want, shot) {
  await p.waitForSelector(`${scope} .exports-box [data-export]`);
  const got = await actions(p, scope);
  check(`${name}: ${want}`, got === want, got);
  check(`${name}: same button style`, await sameLook(p, scope));
  await p.locator(`${scope} .exports-box`).screenshot({ path: shot });
}

const { ctx, p } = await open();

// Radius tool (home).
await p.goto(BASE);
await p.waitForSelector(".tool .exports-box");
await expectBar(
  p,
  "radius",
  "#tool",
  "xlsx,csv,comma,lines,google-ads,meta-ads,kml,geojson,png,share",
  "shot-bar-radius.png",
);

// ZIP map: list tab.
await p.goto(`${BASE}zip-code-map/`);
await p.waitForSelector("#side-panel-list .exports-box [data-export]");
await expectBar(
  p,
  "ZIP map list",
  "#side-panel-list",
  "xlsx,csv,copy,google-ads,meta-ads,kml,geojson,png,share",
  "shot-bar-zipmap.png",
);

// Distance: single and bulk.
await p.goto(`${BASE}zip-code-distance/`);
await p.waitForSelector('.disttool .resultbox[data-status="ready"]');
await expectBar(
  p,
  "distance single",
  ".disttool",
  "copy-result,png,share",
  "shot-bar-distance-single.png",
);
await p.click("#dmode-tab-bulk");
await p.waitForSelector('.bulk-out[data-status="ready"]');
await expectBar(
  p,
  "distance bulk",
  ".disttool",
  "xlsx,csv,copy,png,share",
  "shot-bar-distance-bulk.png",
);
// Share link brings the list back.
await p.fill("#bulk-lines", ["77002, 10001", "77002, 60601"].join("\n"));
await p.click('button:has-text("Calculate all")');
await p.waitForFunction(
  () => document.querySelector(".bulk-out")?.dataset.rows === "2",
);
await p.evaluate(() => navigator.clipboard.writeText(""));
await p.click('.disttool [data-export="share"]');
await p.waitForFunction(async () =>
  /#bulk&list=/.test(await navigator.clipboard.readText()),
);
const link = await p.evaluate(() => navigator.clipboard.readText());
const p2 = await ctx.newPage();
await p2.goto(link);
await p2.waitForFunction(
  () => document.querySelector(".bulk-out")?.dataset.rows === "2",
);
check(
  "distance bulk share link: same list on a new page",
  (await p2.inputValue("#bulk-lines")) === "77002, 10001\n77002, 60601",
  link,
);
await p2.close();

// County: details tab, other ZIPs tab, bulk.
await p.goto(`${BASE}county-by-zip-code/`);
await p.waitForSelector('.countybox[data-status="ready"]');
await toTool(p);
await expectBar(
  p,
  "county details",
  "#cside-panel-details",
  "copy-result,png,share",
  "shot-bar-county-details.png",
);
await p.click("#cside-tab-zips");
await expectBar(
  p,
  "county other ZIPs",
  "#cside-panel-zips",
  "xlsx,csv,copy,png,share",
  "shot-bar-county-zips.png",
);
await p.locator(".countytool").screenshot({ path: "shot-county-tab-zips.png" });
await p.click("#cside-tab-details");
await p.locator(".countytool").screenshot({
  path: "shot-county-tab-details.png",
});
await p.click("#cmode-tab-bulk");
await p.waitForSelector('.bulk-out[data-status="ready"]');
await expectBar(
  p,
  "county bulk",
  ".countytool",
  "xlsx,csv,copy,png,share",
  "shot-bar-county-bulk.png",
);
// Map PNG works on the county map too.
const [dl] = await Promise.all([
  p.waitForEvent("download"),
  p
    .click('.countytool [data-export="png"]')
    .then(() => p.click(".png-pop:popover-open [data-png-download]")),
]);
check(
  "county Map PNG downloads",
  dl.suggestedFilename() === "areazips-county-by-zip-map.png",
  dl.suggestedFilename(),
);
check("no console errors", p.errors.length === 0, p.errors.join(" | "));

await ctx.close();
await browser.close();
process.exit(failCount() ? 1 : 0);
