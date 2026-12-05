// Route group (us): 404 keeps header/footer, soft navigation works, no missing prefetch files;
// theme-init.js (public/js/) still runs before paint.
import { chromium } from "playwright-core";
const BASE = "http://localhost:4173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const bad = [],
  errors = [];
page.on(
  "response",
  (r) =>
    r.status() >= 400 &&
    !r.url().includes("/no-such-page") &&
    bad.push(`${r.status()} ${r.url()}`),
);
page.on("pageerror", (e) => errors.push(String(e)));
const check = (n, ok) => console.log(`${ok ? "PASS" : "FAIL"} ${n}`);
await page.goto(`${BASE}/no-such-page/`);
check("404 has header", await page.locator("header").first().isVisible());
check("404 has footer", await page.locator("footer").first().isVisible());
check(
  "404 one h1 'Page not found'",
  (await page.locator("h1").allTextContents()).join() === "Page not found",
);
// theme-init.js: a plain blocking script in <head> that sets data-theme before paint.
const dark = await browser.newPage({ colorScheme: "dark" });
await dark.goto(`${BASE}/about/`);
const theme = await dark.evaluate(() => {
  const s = document.querySelector('head script[src="/js/theme-init.js"]');
  return {
    blocking: !!s && !s.async && !s.defer,
    theme: document.documentElement.dataset.theme,
  };
});
check("theme-init.js is a blocking script in <head>", theme.blocking);
check("dark scheme sets data-theme=dark", theme.theme === "dark");
await dark.close();
// Client-side navigation through every group page (uses the renamed prefetch files).
await page.goto(`${BASE}/`);
await page.waitForLoadState("networkidle");
for (const path of [
  "/zip-code-map/",
  "/zip-codes/",
  "/zip-codes/tx/",
  "/zip-codes/tx/houston/",
  "/about/",
  "/data-sources/",
  "/contact/",
  "/privacy/",
  "/terms/",
  "/county-by-zip-code/",
  "/zip-code-distance/",
  "/",
]) {
  const link = page.locator(`a[href="${path}"]`).first();
  if (!(await link.count())) {
    await page.goto(`${BASE}${path}`);
    continue;
  }
  await page.evaluate(() => (window.__nav = 1));
  await link.click();
  await page.waitForURL(`${BASE}${path}`);
  await page.waitForLoadState("networkidle");
  check(
    `soft nav to ${path} (no full reload)`,
    (await page.evaluate(() => window.__nav)) === 1,
  );
}
// A tool that wrote its state into the URL (#zip=, ?from=) must not break the
// next link click (history state is kept for the Next.js router).
for (const [path, ready] of [
  ["/zip-code-map/#zip=77002", ".zcard[data-zip='77002']"],
  ["/zip-code-distance/?from=77002&to=10001", ".resultbox .big"],
]) {
  await page.goto(`${BASE}${path}`);
  await page.reload();
  await page.waitForSelector(ready);
  await page.evaluate(() => (window.__nav = 1));
  await page
    .locator('.hdr a[href="/about/"], .ftr a[href="/about/"]')
    .first()
    .click();
  await page.waitForURL(`${BASE}/about/`, { timeout: 15000 }).catch(() => {});
  check(
    `after ${path.split(/[#?]/)[0]} wrote its URL, a link still soft-navigates`,
    page.url() === `${BASE}/about/` &&
      (await page.evaluate(() => window.__nav)) === 1,
    page.url(),
  );
}
check("no 4xx/5xx responses", bad.length === 0);
bad.forEach((b) => console.log("  " + b));
check("no page errors", errors.length === 0);
await browser.close();
