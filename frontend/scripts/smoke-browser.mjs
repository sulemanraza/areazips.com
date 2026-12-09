// Browser part of the smoke test (scripts/smoke.mjs): CSP violations on the
// tools and GA + consent. The browser acts as a normal visitor
// (tests/e2e/visitor.mjs, shared with consent.mjs) so GA can load;
// Cloudflare's /cdn-cgi/trace is answered by the test (US / DE), gtag.js
// loads for real, and every hit to Google Analytics is blocked, so nothing is
// ever recorded in GA.

import { chromium } from "playwright-core";
import { check } from "../tests/e2e/check.mjs";
import { settled, streetOn } from "../tests/e2e/map-wait.mjs";
import {
  GOOGLE_HOSTS,
  GTAG_JS,
  asRealVisitor,
  countryKnown,
} from "../tests/e2e/visitor.mjs";

/** The 4 tools (+ one city page): first view, then the street map. */
const TOOL_PAGES = [
  "/#c=77002&r=5&u=mi&m=any",
  "/zip-code-map/#zip=77002",
  "/zip-code-distance/",
  "/county-by-zip-code/",
  "/zip-codes/tx/houston/",
];
const WAIT_GA_MS = 20000;
/** Time for late CSP reports (e.g. from the MapLibre worker) after the map is still. */
const LATE_REPORT_MS = 500;
/** A request to Google would come this soon after the country check. */
const NO_GOOGLE_WAIT_MS = 2000;

/** New visitor from `loc`: CSP violations, errors and Google requests logged. */
async function visitor(browser, timezoneId, loc) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId,
  });
  await asRealVisitor(ctx, loc);
  await ctx.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  const google = [];
  await ctx.route(GOOGLE_HOSTS, (r) => {
    google.push(r.request().url());
    return GTAG_JS.test(r.request().url()) ? r.continue() : r.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  const cspConsole = [];
  const errors = [];
  // Violations inside the MapLibre worker only reach the console.
  p.on("console", (m) => {
    if (/Content Security Policy|\[Report Only\]/.test(m.text()))
      cspConsole.push(m.text());
    // Blocked GA hits log "ERR_FAILED": expected, skipped.
    else if (m.type() === "error" && !GOOGLE_HOSTS.test(m.location().url))
      errors.push(m.text().slice(0, 200));
  });
  p.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  return { ctx, p, google, cspConsole, errors };
}

/** Does gtag.js get requested within WAIT_GA_MS? Start before the action. */
const gtagRequested = (p) =>
  p
    .waitForRequest(GTAG_JS, { timeout: WAIT_GA_MS })
    .then(() => true)
    .catch(() => false);

/** CSP: open each tool + its street map; 0 violations expected. */
async function cspChecks(browser, base, warn) {
  const { ctx, p, cspConsole, errors } = await visitor(
    browser,
    "America/New_York",
    "US",
  );
  for (const path of TOOL_PAGES) {
    // The street button is in the static HTML: wait until the page has
    // hydrated and loaded its data, or the click is lost before React runs.
    await p.goto(base + path, { waitUntil: "networkidle" });
    if ((await p.locator("button[data-street]").count()) > 0) {
      await streetOn(p);
      for (let i = 0; i < 3; i++)
        await p.getByRole("button", { name: "Zoom in" }).first().click();
      await settled(p, ".street-map");
    } else warn(`${path}: no street map button found`);
    await p.waitForTimeout(LATE_REPORT_MS);
    // Short and unique: "directive blocked-URL" without the query string.
    const seen = new Set(
      [...(await p.evaluate(() => window.__csp)), ...cspConsole].map((v) =>
        v.split("?")[0].slice(0, 140),
      ),
    );
    check(
      `CSP: 0 violations on ${path}`,
      seen.size === 0,
      [...seen].slice(0, 4).join(" | "),
    );
    cspConsole.length = 0;
  }
  if (errors.length)
    warn("console errors on tool pages", errors.slice(0, 3).join(" | "));
  await ctx.close();
}

/** GA for a US visitor: gtag.js loads, no banner. */
async function gaUs(browser, base) {
  const { ctx, p } = await visitor(browser, "America/New_York", "US");
  const loaded = gtagRequested(p);
  await p.goto(base + "/");
  check(
    "GA: gtag.js loads for a US visitor (no banner)",
    (await loaded) && !(await p.locator(".consent").isVisible()),
  );
  await ctx.close();
}

/** GA for a German visitor: banner, no request to Google before Accept. */
async function gaDe(browser, base) {
  const { ctx, p, google } = await visitor(browser, "Europe/Berlin", "DE");
  await p.goto(base + "/");
  await p.waitForSelector(".consent");
  await countryKnown(p);
  await p.waitForTimeout(NO_GOOGLE_WAIT_MS);
  check(
    "GA: DE visitor sees the banner, no request to Google before a choice",
    google.length === 0,
    google.slice(0, 2).join(" "),
  );
  const loaded = gtagRequested(p);
  await p.click('.consent button[data-choice="granted"]');
  check("GA: gtag.js loads after Accept (DE)", await loaded);
  await ctx.close();
}

/** Run all browser checks; `warn` prints a WARN line. */
export async function runBrowserChecks({ base, gaInBuild, warn }) {
  const browser = await chromium.launch();
  try {
    await cspChecks(browser, base, warn);
    if (gaInBuild) {
      await gaUs(browser, base);
      await gaDe(browser, base);
    } else warn("GA checks skipped: GA is off in this build");
  } finally {
    await browser.close();
  }
}
