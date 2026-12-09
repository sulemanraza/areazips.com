// Safari engine (Playwright WebKit): iPhone + desktop Safari. The 4 tools and
// a city page load and work without page errors – our bundles ship without
// Next.js' polyfill module (next.config.ts resolveAlias, lib/no-polyfills.js),
// so Safari must have everything natively. Also the tab panels: role
// "tabpanel" on a div, never on the form inside (Lighthouse aria-allowed-role).
// Note: Playwright's WebKit is a current Safari engine, not iOS 16.4 itself.
import { devices, webkit } from "playwright-core";
import { BASE, check, failCount } from "./helpers.mjs";

const browser = await webkit.launch();

/** New WebKit page with error logs. */
async function open(profile) {
  const ctx = await browser.newContext(profile);
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  // Safari ignores a Report-Only CSP without "report-to" and says so on every
  // page; that note goes away when the CSP is enforced (DEPLOY.md, launch day).
  p.on("console", (m) => {
    if (m.type() !== "error") return;
    if (/delivered in report-only mode, but does not specify/.test(m.text()))
      return;
    p.errors.push(m.text());
  });
  return { ctx, p };
}

/** Tab panels are divs; the forms inside them carry no role. */
const tabPanelsOk = (p) =>
  p.evaluate(
    () =>
      document.querySelectorAll("form[role]").length === 0 &&
      [...document.querySelectorAll('[role="tabpanel"]')].every(
        (el) => el.tagName === "DIV",
      ),
  );

/**
 * Leave a page only when its data loads are done: WebKit cancels requests
 * still running on navigation and logs them as "Fetch API cannot load …
 * due to access control checks", which would look like a real error.
 */
const settle = (p) => p.waitForLoadState("networkidle");

const PROFILES = [
  ["iPhone", devices["iPhone 13"]],
  ["desktop Safari", { viewport: { width: 1440, height: 1000 } }],
];

for (const [name, profile] of PROFILES) {
  const { ctx, p } = await open(profile);

  await p.goto(`${BASE}#c=77002&r=5&u=mi&m=any`);
  await p.waitForSelector('.results[data-status="ready"]');
  check(
    `${name}: radius tool lists ZIPs`,
    (await p.locator(".tbl-wrap tbody tr").count()) > 0,
  );

  await settle(p);
  await p.goto(`${BASE}zip-code-map/#zip=77002`);
  await p.waitForSelector('.zcard[data-zip="77002"]');
  check(`${name}: ZIP map shows the 77002 card`, true);

  await settle(p);
  await p.goto(`${BASE}zip-code-distance/`);
  await p.fill("#from", "77002");
  await p.fill("#to", "10001");
  await p.click('button:has-text("Find distance")');
  await p.waitForSelector('.resultbox[data-status="ready"] .big[data-miles]');
  const miles = Number(await p.getAttribute(".big[data-miles]", "data-miles"));
  check(`${name}: distance 77002 → 10001`, miles > 1000, String(miles));
  check(`${name}: distance tab panels are divs`, await tabPanelsOk(p));

  await settle(p);
  await p.goto(`${BASE}county-by-zip-code/`);
  await p.fill("#county-zip", "77083");
  await p.click('button:has-text("Find county")');
  await p.waitForSelector('.countybox[data-zip="77083"][data-status="ready"]');
  check(`${name}: county lookup 77083`, true);
  await p.click('[role="tab"]:has-text("Bulk")');
  check(
    `${name}: county bulk tab opens its panel`,
    await p.isVisible("#county-bulk"),
  );
  check(`${name}: county tab panels are divs`, await tabPanelsOk(p));

  await settle(p);
  await p.goto(`${BASE}zip-codes/tx/houston/`);
  await p.waitForSelector('.loclist[data-status="ready"]');
  check(
    `${name}: Houston page lists its ZIPs`,
    Number(await p.getAttribute(".loclist", "data-rows")) > 100,
  );

  await settle(p);
  check(
    `${name}: no page errors`,
    p.errors.length === 0,
    p.errors.slice(0, 3).join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
