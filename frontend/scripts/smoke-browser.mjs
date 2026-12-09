// Browser part of the smoke test (scripts/smoke.mjs): CSP violations on the
// tools and GA + consent. The browser pretends to be a normal visitor
// (navigator.webdriver = false, as in tests/e2e/consent.mjs) so GA can load;
// Cloudflare's /cdn-cgi/trace is answered here (US / DE), and every hit to
// Google Analytics is blocked, so nothing is ever recorded in GA.

import { chromium } from "playwright-core";
import { streetOn } from "../tests/e2e/map-wait.mjs";

/** The 4 tools (+ one city page): first view, then the street map. */
const TOOL_PAGES = [
  "/#c=77002&r=5&u=mi&m=any",
  "/zip-code-map/#zip=77002",
  "/zip-code-distance/",
  "/county-by-zip-code/",
  "/zip-codes/tx/houston/",
];
const GTAG_JS = /googletagmanager\.com\/gtag\/js\?id=G-/;
const GOOGLE =
  /googletagmanager\.com|google-analytics\.com|analytics\.google\.com/;
const WAIT_GA_MS = 20000;

/** New visitor: time zone + country, CSP violations and Google requests logged. */
async function visitor(browser, { timezoneId, loc }) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId,
  });
  await ctx.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", {
      get: () => false,
    });
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  await ctx.route("**/cdn-cgi/trace", (r) =>
    r.fulfill({
      contentType: "text/plain",
      body: `fl=1\nh=smoke\nloc=${loc}\n`,
    }),
  );
  const google = [];
  // gtag.js loads for real (tests CSP + the ID); hits to GA are blocked.
  await ctx.route(GOOGLE, (r) => {
    google.push(r.request().url());
    return GTAG_JS.test(r.request().url()) ? r.continue() : r.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.cspConsole = [];
  p.errors = [];
  // Violations inside the MapLibre worker only reach the console.
  p.on("console", (m) => {
    if (/Content Security Policy|\[Report Only\]/.test(m.text()))
      p.cspConsole.push(m.text().slice(0, 200));
    // Blocked GA hits (route.abort above) log "ERR_FAILED": expected, skipped.
    else if (m.type() === "error" && !GOOGLE.test(m.location().url))
      p.errors.push(m.text().slice(0, 200));
  });
  p.on("pageerror", (e) => p.errors.push(String(e).slice(0, 200)));
  return { ctx, p, google };
}

const waitFor = async (test, ms) => {
  for (let t = 0; t < ms && !test(); t += 250)
    await new Promise((ok) => setTimeout(ok, 250));
  return test();
};

/** CSP: open each tool + its street map; 0 violations expected. */
async function cspChecks(browser, base, check, warn) {
  const { ctx, p, google } = await visitor(browser, {
    timezoneId: "America/New_York",
    loc: "US",
  });
  for (const path of TOOL_PAGES) {
    await p.goto(base + path, { waitUntil: "load" });
    await p.waitForTimeout(1500);
    const hasStreet = (await p.locator("button[data-street]").count()) > 0;
    if (hasStreet) {
      await streetOn(p);
      for (let i = 0; i < 3; i++)
        await p.getByRole("button", { name: "Zoom in" }).first().click();
      await p.waitForTimeout(2500);
    } else warn(`${path}: no street map button found`);
    // Short and unique: "directive blocked-URL" without the query string.
    const seen = [
      ...new Set(
        [...(await p.evaluate(() => window.__csp)), ...p.cspConsole].map((v) =>
          v.split("?")[0].slice(0, 140),
        ),
      ),
    ];
    check(
      `CSP: 0 violations on ${path}`,
      seen.length === 0,
      seen.slice(0, 4).join(" | "),
    );
    p.cspConsole = [];
  }
  if (p.errors.length)
    warn("console errors on tool pages", p.errors.slice(0, 3).join(" | "));
  await ctx.close();
  return google;
}

/** GA: loads for a US visitor, not before Accept for a German one. */
async function gaChecks(browser, base, check) {
  {
    const { ctx, p, google } = await visitor(browser, {
      timezoneId: "America/New_York",
      loc: "US",
    });
    await p.goto(base + "/");
    const loaded = await waitFor(
      () => google.some((u) => GTAG_JS.test(u)),
      WAIT_GA_MS,
    );
    check(
      "GA: gtag.js loads for a US visitor (no banner)",
      loaded && !(await p.locator(".consent").isVisible()),
    );
    await ctx.close();
  }
  {
    const { ctx, p, google } = await visitor(browser, {
      timezoneId: "Europe/Berlin",
      loc: "DE",
    });
    await p.goto(base + "/");
    await p.waitForSelector(".consent");
    await p.waitForFunction(
      () => sessionStorage.getItem("az-country") !== null,
    );
    await p.waitForTimeout(4000);
    check(
      "GA: DE visitor sees the banner, no request to Google before a choice",
      google.length === 0,
      google.slice(0, 2).join(" "),
    );
    await p.click('.consent button[data-choice="granted"]');
    const loaded = await waitFor(
      () => google.some((u) => GTAG_JS.test(u)),
      WAIT_GA_MS,
    );
    check("GA: gtag.js loads after Accept (DE)", loaded);
    await ctx.close();
  }
}

/** Run all browser checks; `check` / `warn` print the result lines. */
export async function runBrowserChecks({ base, gaInBuild, check, warn }) {
  const browser = await chromium.launch();
  try {
    await cspChecks(browser, base, check, warn);
    if (gaInBuild) await gaChecks(browser, base, check);
    else warn("GA checks skipped: GA is off in this build");
  } finally {
    await browser.close();
  }
}
