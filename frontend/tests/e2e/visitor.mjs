// A "real" visitor for the GA + consent checks (consent.mjs and
// scripts/smoke-browser.mjs). GA stays off in automated browsers, so this
// hides navigator.webdriver, and it answers Cloudflare's /cdn-cgi/trace
// itself to pick the visitor's country. No side effects. Not a suite.

/** gtag.js loaded with a Measurement ID (not Tag Manager). */
export const GTAG_JS = /gtag\/js\?id=G-/;
/** Every Google Analytics host: gtag.js and the hits. */
export const GOOGLE_HOSTS =
  /googletagmanager\.com|google-analytics\.com|analytics\.google\.com/;

/**
 * Make a browser context look like a normal visitor from country `loc`
 * (null = the trace answers 404); `traceDelay` (ms) slows the country check.
 */
export async function asRealVisitor(ctx, loc, traceDelay = 0) {
  await ctx.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", {
      get: () => false,
    });
  });
  await ctx.route("**/cdn-cgi/trace", async (r) => {
    if (traceDelay) await new Promise((ok) => setTimeout(ok, traceDelay));
    return loc
      ? r.fulfill({
          contentType: "text/plain",
          body: `fl=1\nh=areazips.com\nloc=${loc}\ntls=TLSv1.3\n`,
        })
      : r.fulfill({ status: 404, body: "" });
  });
}

/** Wait until the country check is done (key = COUNTRY_STORAGE_KEY in lib/analytics/consent.ts). */
export const countryKnown = (p) =>
  p.waitForFunction(() => sessionStorage.getItem("az-country") !== null);
