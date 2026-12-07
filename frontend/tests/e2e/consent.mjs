// Google Analytics 4 + consent (production build with NEXT_PUBLIC_GA_ID).
// Analytics stays off in automated browsers, so this suite pretends to be a
// normal browser (navigator.webdriver = false), answers Cloudflare's
// /cdn-cgi/trace itself (DE / US / none) and replaces gtag.js with an empty
// stub: nothing ever reaches Google. Checks: banner only for consent
// countries (country or Europe/* time zone), basic mode there (no request
// to Google before Accept), Accept / Reject remembered,
// "Cookie settings", "Your privacy choices", CLS 0, and that no page_view or
// event carries a query string, hash, ZIP code or coordinate.
// Screenshots: consent-*.png.
import { BASE, browser, check, failCount } from "./helpers.mjs";

const html = await (await fetch(BASE)).text();
if (!html.includes("/js/consent-init.js")) {
  // Build without a GA ID: nothing to test, say so (not a failure).
  console.log("PASS consent: GA is off in this build (no NEXT_PUBLIC_GA_ID)");
  await browser.close();
  process.exit(0);
}

const STORAGE = "az-consent";
/** gtag.js loaded with a Measurement ID (not Tag Manager). */
const GTAG_JS = /gtag\/js\?id=G-/;

/**
 * New page as a "real" visitor from `loc` (null = no trace answer).
 * `traceDelay` (ms) slows the country check; `blockStorage` makes
 * localStorage / sessionStorage throw like a browser with cookies blocked.
 */
async function visitor(
  loc,
  { traceDelay = 0, blockStorage = false, ...opts } = {},
) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
    ...opts,
  });
  if (blockStorage)
    await ctx.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"])
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException("Access is denied", "SecurityError");
          },
        });
    });
  await ctx.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", {
      get: () => false,
    });
    // Layout shifts, read by the CLS check.
    window.__shifts = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        if (!e.hadRecentInput) window.__shifts += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const google = [];
  await ctx.route("**/cdn-cgi/trace", async (r) => {
    if (traceDelay) await new Promise((ok) => setTimeout(ok, traceDelay));
    return loc
      ? r.fulfill({
          contentType: "text/plain",
          body: `fl=1\nh=areazips.com\nloc=${loc}\ntls=TLSv1.3\n`,
        })
      : r.fulfill({ status: 404, body: "" });
  });
  await ctx.route(/googletagmanager\.com|google-analytics\.com/, (r) => {
    google.push(r.request().url());
    return r.request().url().includes("/gtag/js")
      ? r.fulfill({ contentType: "text/javascript", body: "/* stub */" })
      : r.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  return { ctx, p, google };
}

/** dataLayer entries as plain arrays. */
const layer = (p) =>
  p.evaluate(() =>
    (window.dataLayer ?? []).map((a) => JSON.parse(JSON.stringify([...a]))),
  );
/** Wait until the country check is done (cached per session). */
const countryKnown = (p) =>
  p.waitForFunction(() => sessionStorage.getItem("az-country") !== null);
const bannerShown = (p) => p.locator(".consent").isVisible();
/** Wait until GA's config is in dataLayer (gtag.js has been put on the page). */
const gaConfigured = (p) =>
  p.waitForFunction(() =>
    (window.dataLayer ?? []).some((a) => a[0] === "config"),
  );

// ---------- Germany: banner, denied by default, Reject / Accept ----------
{
  const { ctx, p, google } = await visitor("DE");
  await p.goto(BASE);
  await p.waitForSelector(".consent");
  // The country is stored in the same idle step that would start GA: a short
  // wait lets React render whatever follows.
  await countryKnown(p);
  await p.waitForTimeout(500);
  const dl = await layer(p);
  const eu = dl.find((e) => e[0] === "consent" && e[2]?.region);
  check(
    "DE: consent default denied for the consent countries",
    eu &&
      eu[2].analytics_storage === "denied" &&
      eu[2].ad_storage === "denied" &&
      eu[2].ad_user_data === "denied" &&
      eu[2].ad_personalization === "denied" &&
      eu[2].region.includes("DE") &&
      eu[2].region.includes("GB") &&
      eu[2].region.includes("CH") &&
      !eu[2].region.includes("US"),
  );
  check(
    "DE: default granted elsewhere (no region)",
    dl.some(
      (e) =>
        e[0] === "consent" &&
        e[1] === "default" &&
        !e[2].region &&
        e[2].analytics_storage === "granted",
    ),
  );
  // Consent Mode basic mode: nothing reaches Google before a choice.
  check(
    "DE: no choice → no request to googletagmanager.com or google-analytics.com",
    google.length === 0,
    google.join(" "),
  );
  check(
    "DE: no choice → gtag.js not on the page, no config",
    !dl.some((e) => e[0] === "config") &&
      !(await p.evaluate(
        () => !!document.querySelector('script[src*="googletagmanager"]'),
      )),
  );
  await p.screenshot({ path: "consent-de-banner.png" });
  const box = await p.locator(".consent-box").boundingBox();
  check(
    "DE: banner fixed at the bottom, inside the screen",
    box && box.y + box.height <= 900 && box.y > 450,
  );
  // Banner is keyboard reachable: buttons are real buttons.
  check(
    "DE: Reject and Accept buttons",
    (await p.locator(".consent button[data-choice]").count()) === 2,
  );
  // No events before consent.
  await p.click("button[data-street]");
  await p.waitForTimeout(300);
  check(
    "DE: no events before a choice (track is a no-op)",
    !(await layer(p)).some((e) => e[0] === "event"),
  );
  await p.click('.consent button[data-choice="denied"]');
  check("DE: Reject closes the banner", !(await bannerShown(p)));
  check(
    "DE: Reject stored",
    (await p.evaluate((k) => localStorage.getItem(k), STORAGE)) === "denied",
  );
  check(
    "DE: Reject → consent update denied",
    (await layer(p)).some(
      (e) =>
        e[0] === "consent" &&
        e[1] === "update" &&
        e[2].analytics_storage === "denied",
    ),
  );
  const sentBefore = google.length;
  await p.reload();
  await countryKnown(p);
  await p.waitForTimeout(1500);
  check(
    "DE: choice remembered after reload (no banner)",
    !(await bannerShown(p)),
  );
  check(
    "DE: after Reject no gtag.js is loaded and no page_view is sent",
    google.length === sentBefore &&
      !(await layer(p)).some((e) => e[0] === "config" || e[1] === "page_view"),
    google.slice(sentBefore).join(" "),
  );
  const cookieBtn = p.locator("button.link-btn", {
    hasText: "Cookie settings",
  });
  check("DE: footer shows Cookie settings", await cookieBtn.isVisible());
  await cookieBtn.click();
  await p.waitForSelector(".consent");
  check(
    "DE: Cookie settings reopens the banner with focus on it",
    await p.evaluate(() =>
      document.activeElement?.closest(".consent") ? true : false,
    ),
  );
  await p.click('.consent button[data-choice="granted"]');
  check(
    "DE: Accept stored",
    (await p.evaluate((k) => localStorage.getItem(k), STORAGE)) === "granted",
  );
  await gaConfigured(p);
  const accepted = await layer(p);
  check(
    "DE: Accept loads gtag.js with the Measurement ID only (no Tag Manager)",
    google.some((u) => GTAG_JS.test(u)) &&
      !google.some((u) => /gtm\.js|GTM-/.test(u)),
    google.join(" "),
  );
  check(
    "DE: consent defaults come before GA's config",
    accepted.findIndex((e) => e[0] === "consent") <
      accepted.findIndex((e) => e[0] === "config"),
  );
  // Returning visitor (Accept stored) on a URL with a typed ZIP: GA loads at
  // once, and its first page view must still be clean.
  await p.goto(`${BASE}zip-code-distance/?from=77002&to=77584#bulk`);
  await countryKnown(p);
  await gaConfigured(p);
  const back = await layer(p);
  const firstSet = back.findIndex(
    (e) => e[0] === "set" && e[1]?.page_location !== undefined,
  );
  check(
    "DE: after Accept, clean page_location is set before GA's config",
    firstSet !== -1 &&
      firstSet < back.findIndex((e) => e[0] === "config") &&
      !JSON.stringify(back).includes("77002"),
    JSON.stringify(back[firstSet]),
  );
  check(
    "DE: after Accept the head script grants analytics on load",
    back.some(
      (e) =>
        e[0] === "consent" &&
        e[1] === "update" &&
        e[2].analytics_storage === "granted",
    ),
  );
  check("DE: no console errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// ---------- No trace: the time zone decides ----------
for (const [timezoneId, want] of [
  ["Europe/Berlin", true],
  ["America/Chicago", false],
]) {
  const { ctx, p } = await visitor(null, { timezoneId });
  await p.goto(BASE + "about/");
  await countryKnown(p);
  await p.waitForTimeout(400);
  check(
    `no trace, ${timezoneId}: banner ${want ? "shown" : "not shown"}`,
    (await bannerShown(p)) === want,
  );
  await ctx.close();
}

// ---------- United States: no banner, events, clean URLs ----------
{
  const { ctx, p, google } = await visitor("US");
  await p.goto(`${BASE}zip-code-distance/?from=77002&to=77584#bulk`);
  await countryKnown(p);
  await gaConfigured(p);
  check("US: no banner", !(await bannerShown(p)));
  check(
    "US: gtag.js loads without a choice (not a consent country)",
    google.some((u) => GTAG_JS.test(u)),
    google.join(" "),
  );
  check(
    "US: Cookie settings hidden (place kept)",
    await p.evaluate(() => {
      const li = document.querySelector(".consent-only");
      return li && getComputedStyle(li).visibility === "hidden";
    }),
  );
  // CLS of consent + footer links on a page without a map (the map key
  // itself moves 0.0002 on tool pages, with or without GA).
  await p.goto(BASE + "about/");
  await p.waitForTimeout(800);
  check(
    "US: CLS 0 with consent check + footer links",
    (await p.evaluate(() => window.__shifts)) === 0,
  );

  // Actions that send events.
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  await p.click("button[data-street]");
  await p.click('.exports-box [data-export="csv"]');
  await p.waitForTimeout(500);
  // Soft navigation to another page: one page_view; a hash change: none.
  await p.click('.hdr a[href="/zip-code-map/"]');
  await p.waitForURL(/zip-code-map/);
  await p.waitForTimeout(500);
  await p.evaluate(() => (location.hash = "zip=77002"));
  await p.waitForTimeout(800);
  const dl = await layer(p);
  const events = dl.filter((e) => e[0] === "event");
  const names = events.map((e) => e[1]);
  check(
    "US: street_map + export events sent",
    names.includes("street_map") && names.includes("export"),
    names.join(", "),
  );
  check(
    "US: export event = tool + format only",
    JSON.stringify(events.find((e) => e[1] === "export")?.[2]) ===
      JSON.stringify({ tool: "radius", format: "csv" }),
  );
  check(
    "US: one page_view for the new page, none for the hash change",
    names.filter((n) => n === "page_view").length === 1,
    names.join(", "),
  );
  const sent = dl.filter((e) => ["event", "set", "config"].includes(e[0]));
  const text = JSON.stringify(sent);
  check(
    "page_location / page_referrer never carry a query string or hash",
    sent
      .flatMap((e) => [e[1]?.page_location, e[1]?.page_referrer])
      .filter(Boolean)
      .every((u) => !u.includes("?") && !u.includes("#")),
    text.slice(0, 300),
  );
  check(
    "nothing sent holds a ZIP code or a coordinate",
    !/\d{5}|\d\.\d{3}/.test(text),
    text.slice(0, 300),
  );

  // "Your privacy choices": analytics off, remembered, no more events.
  await p.click("button[data-privacy-choices]");
  check(
    "US: Your privacy choices → stored denied + message",
    (await p.evaluate((k) => localStorage.getItem(k), STORAGE)) === "denied" &&
      (await p.textContent(".privacy-done"))?.includes("off"),
  );
  check(
    "US: Your privacy choices → consent update denied",
    (await layer(p)).some(
      (e) =>
        e[0] === "consent" &&
        e[1] === "update" &&
        e[2].analytics_storage === "denied",
    ),
  );
  const before = (await layer(p)).filter((e) => e[0] === "event").length;
  await p.click("button[data-street]");
  await p.waitForTimeout(300);
  check(
    "US: after opting out, track() sends nothing",
    (await layer(p)).filter((e) => e[0] === "event").length === before,
  );
  check(
    "US: opt-out sets Google's ga-disable switch",
    await p.evaluate(() =>
      Object.keys(window).some(
        (k) => k.startsWith("ga-disable-G-") && window[k] === true,
      ),
    ),
  );
  await p.click('.hdr a[href="/zip-codes/"]');
  await p.waitForURL(/zip-codes/);
  await p.waitForTimeout(500);
  check(
    "US: after opting out, a new page sends no page_view",
    (await layer(p)).filter((e) => e[0] === "event").length === before,
  );
  check("US: no console errors", p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// ---------- Banner closes at once: early click, storage blocked ----------
// Accept before the country check is done (slow trace): the banner closes at
// once and does not come back when the check ends.
{
  const { ctx, p } = await visitor("DE", {
    timezoneId: "Europe/Berlin",
    traceDelay: 2500,
  });
  await p.goto(BASE + "about/");
  await p.waitForSelector(".consent");
  await p.click('.consent button[data-choice="granted"]');
  await p.waitForTimeout(150);
  check(
    "early Accept (country check still running): banner closes at once",
    !(await bannerShown(p)) &&
      (await p.evaluate(() => sessionStorage.getItem("az-country"))) === null,
  );
  await countryKnown(p);
  await p.waitForTimeout(400);
  check(
    "early Accept: banner stays closed after the country check",
    !(await bannerShown(p)),
  );
  check(
    "early Accept: no console errors",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}
// Storage blocked (cookies off): choices cannot be saved, but Accept and
// Reject still close the banner and nothing throws.
for (const choice of ["granted", "denied"]) {
  const { ctx, p } = await visitor("DE", { blockStorage: true });
  await p.goto(BASE + "about/");
  await p.waitForSelector(".consent", { state: "visible" });
  await p.click(`.consent button[data-choice="${choice}"]`);
  await p.waitForTimeout(150);
  check(
    `storage blocked: ${choice} closes the banner`,
    !(await bannerShown(p)),
  );
  check(
    `storage blocked (${choice}): no errors`,
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- Search counting: only valid input is a search ----------
{
  const { ctx, p } = await visitor("US");
  const searches = async () =>
    (await layer(p)).filter((e) => e[0] === "event" && e[1] === "tool_search");
  await p.goto(BASE + "zip-code-distance/");
  await gaConfigured(p);
  await p.waitForSelector('.resultbox[data-status="ready"]');
  await p.fill("#from", "");
  await p.fill("#to", "");
  await p.click('button[aria-label="Swap the two places"]');
  await p.click('form[aria-label="Two ZIP codes"] button[type="submit"]');
  await p.fill("#from", "123");
  await p.click('form[aria-label="Two ZIP codes"] button[type="submit"]');
  await p.waitForTimeout(500);
  check(
    "distance: empty / wrong input sends no tool_search (Find + Swap)",
    (await searches()).length === 0,
    JSON.stringify(await searches()),
  );
  await p.fill("#from", "77002");
  await p.fill("#to", "77584");
  await p.click('form[aria-label="Two ZIP codes"] button[type="submit"]');
  await p.click('button[aria-label="Swap the two places"]');
  await p.waitForTimeout(500);
  check(
    "distance: valid Find + Swap → 2 tool_search {tool, mode} only",
    JSON.stringify((await searches()).map((e) => e[2])) ===
      JSON.stringify([
        { tool: "distance", mode: "single" },
        { tool: "distance", mode: "single" },
      ]),
    JSON.stringify(await searches()),
  );
  await p.goto(BASE + "zip-code-map/");
  await gaConfigured(p);
  await p.waitForSelector("#map-search");
  for (const text of ["", "1234"]) {
    await p.fill("#map-search", text);
    await p.click('form[aria-label="Find on the map"] button[type="submit"]');
  }
  await p.waitForTimeout(500);
  check(
    "ZIP map: empty / wrong search sends no tool_search",
    (await searches()).length === 0,
    JSON.stringify(await searches()),
  );
  await p.fill("#map-search", "77002");
  await p.click('form[aria-label="Find on the map"] button[type="submit"]');
  await p.waitForTimeout(800);
  check(
    "ZIP map: a found ZIP → 1 tool_search (search)",
    JSON.stringify((await searches()).map((e) => e[2])) ===
      JSON.stringify([{ tool: "zip_map", mode: "search" }]),
    JSON.stringify(await searches()),
  );
  check(
    "search counting: no console errors",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// ---------- Automated browser (tests): GA never loads ----------
{
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  const google = [];
  p.on("request", (r) => /google/.test(r.url()) && google.push(r.url()));
  await p.goto(BASE);
  await p.waitForTimeout(1500);
  check(
    "webdriver: no request to Google, no banner",
    google.length === 0 && !(await p.locator(".consent").isVisible()),
    google.join(" "),
  );
  await ctx.close();
}

// ---------- Phone: banner fits, CLS 0 ----------
{
  const { ctx, p } = await visitor("FR", {
    viewport: { width: 360, height: 740 },
  });
  await p.goto(BASE + "data-sources/");
  await p.waitForSelector(".consent");
  const r = await p.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    shifts: window.__shifts,
  }));
  check("FR 360 px: no sideways scroll with the banner", r.scroll <= 360);
  check("FR 360 px: banner causes no layout shift", r.shifts === 0);
  await p.screenshot({ path: "consent-fr-360.png" });
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
