// Review fixes of the state / city pages (2026-12-07): "Show more" keeps its
// rows when the HUD splits arrive; a county-card link clicked right after
// typing wins over the search box's delayed hash; the stats bar says
// "Loading…" while a link filter waits for the full list; PO squares under
// the city pin stay hidden after a light / dark switch on the street map.
import {
  BASE,
  browser,
  check,
  failCount,
  open,
  streetOn,
  toTool,
} from "./helpers.mjs";

const READY = '.loclist[data-status="ready"]';
const rowsShown = (p) => p.locator(".loclist tbody tr").count();
const stat = (p, label) =>
  p.textContent(`[data-stat="${label}"] .val`).then((t) => (t ?? "").trim());

// "Show more" + late HUD splits (Texas: splits load in idle time).
{
  const { ctx, p } = await open();
  // Hold the county splits until "Show more" was pressed (they come later).
  let releaseSplits;
  const splitsHeld = new Promise((r) => (releaseSplits = r));
  await p.route("**/data/us/county/tx.json", async (route) => {
    await splitsHeld;
    await route.continue();
  });
  await p.goto(BASE + "zip-codes/tx/");
  await p.waitForSelector(READY);
  await p.click(".loclist .more-btn");
  await p.click(".loclist .more-btn");
  const before = await rowsShown(p);
  releaseSplits();
  await p.waitForSelector(".loclist .share", { timeout: 20000 }); // splits are in
  await p.waitForTimeout(500);
  const after = await rowsShown(p);
  check(
    "TX: 'Show more' keeps its rows when the county splits arrive",
    before === 900 && after === 900,
    `${before} → ${after}`,
  );
  // Typing, then a county card link at once: the link wins (no late search hash).
  await p.fill("#loc-q", "katy");
  await p.click('.bycounty a[href="#c=48201"]');
  await p.waitForTimeout(700);
  check(
    "TX: county link right after typing is not overwritten by the search",
    p.url().endsWith("#c=48201") && (await p.inputValue("#loc-q")) === "",
    p.url(),
  );
  check("TX: no console errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// Stats bar while a link filter waits for the full list (slow ZIP file).
{
  const { ctx, p } = await open();
  let release;
  const held = new Promise((r) => (release = r));
  await p.route("**/data/us/zips/tx.json", async (route) => {
    await held;
    await route.continue();
  });
  await p.goto(BASE + "zip-codes/tx/#c=48201");
  await p.waitForSelector("[data-loading] .totals");
  check(
    "TX #c=48201 loading: stats say Loading…, not the Texas totals",
    (await stat(p, "In this list")) === "Loading…" &&
      (await stat(p, "Counties")) === "Loading…",
    await stat(p, "In this list"),
  );
  release();
  await p.waitForSelector(READY);
  check(
    "TX #c=48201 loaded: real figures (229 of 2,600)",
    (await stat(p, "In this list")) === "229of 2,600" &&
      !(await p.$("[data-loading]")),
    await stat(p, "In this list"),
  );
  check(
    "loading: no console errors",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// Street map: PO squares under the pin stay hidden after a theme switch.
{
  const { ctx, p } = await open();
  await p.goto(BASE + "zip-codes/tx/houston/");
  await p.waitForSelector(READY);
  await toTool(p);
  await p.waitForSelector(".zmap path.zp.on", { timeout: 30000 });
  await streetOn(p);
  await p.waitForSelector(".street-map[data-po-under]");
  const before = await p.getAttribute(".street-map", "data-po-under");
  await p.click('button[aria-label="Switch dark or light theme"]');
  await p
    .waitForSelector('.street-map[data-status="loading"]', { timeout: 5000 })
    .catch(() => {});
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.waitForTimeout(1200);
  const after = await p.getAttribute(".street-map", "data-po-under");
  // The switch clears the list; it is only back if it was worked out again.
  check(
    "Houston street map: squares under the pin hidden again after a theme switch",
    before.trim() !== "" && after === before,
    `${before} → ${after}`,
  );
  check(
    "theme: no console errors",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
