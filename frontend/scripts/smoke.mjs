// Smoke test for a deployed AreaZips (Cloudflare Pages) or the local build.
//
// Usage (from frontend/):
//   npm run smoke -- https://areazips.pages.dev
//   npm run smoke -- http://localhost:4173     (out/ served by tests/e2e/serve.mjs)
//
// HTTP checks here; browser checks (CSP violations on the tools, GA + consent)
// in smoke-browser.mjs. Prints PASS / FAIL / WARN lines; exit code 1 on any FAIL.
// Never sends data to Google Analytics: GA hits are blocked in the browser.

import { runBrowserChecks } from "./smoke-browser.mjs";

const arg = process.argv[2];
if (!arg || !/^https?:\/\//.test(arg)) {
  console.error(
    "Usage: npm run smoke -- <url>  (e.g. https://areazips.pages.dev)",
  );
  process.exit(2);
}
const BASE = arg.replace(/\/+$/, "");
const HOST = new URL(BASE).host;
const IS_PAGES_DEV = HOST.endsWith(".pages.dev");
const WRONG_URLS = ["/no-such-page-smoke-test/", "/404/", "/_not-found/"];

let fails = 0;
/** Print one result line. */
function check(name, ok, info = "") {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
}
/** Not a failure, but SR should know. */
const warn = (name, info = "") =>
  console.log(`WARN ${name}${info ? " – " + info : ""}`);

const get = (path, init = {}) =>
  fetch(BASE + path, { redirect: "manual", ...init });
const header = (res, name) => res.headers.get(name) ?? "";

// ---------- robots.txt + sitemap: every URL answers 200 ----------
const robots = await get("/robots.txt");
const robotsText = await robots.text();
check("robots.txt 200", robots.status === 200, String(robots.status));
check("robots.txt names the sitemap", /Sitemap: https?:\/\//.test(robotsText));
check("robots.txt keeps /data/ out", robotsText.includes("Disallow: /data/"));

const sitemap = await get("/sitemap.xml");
const xml = await sitemap.text();
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
);
check(
  "sitemap.xml 200",
  sitemap.status === 200 && paths.length > 0,
  `${paths.length} URLs`,
);
const bad = [];
for (const path of paths) {
  const res = await get(path);
  if (res.status !== 200 || !header(res, "content-type").includes("text/html"))
    bad.push(`${res.status} ${path}`);
}
check(
  `all ${paths.length} sitemap URLs 200 (HTML)`,
  bad.length === 0,
  bad.join(", "),
);

// ---------- 404 + trailing slash ----------
for (const path of WRONG_URLS) {
  const res = await get(path);
  const body = await res.text();
  check(
    `${path} → status 404 with our 404 page`,
    res.status === 404 && body.includes("Page not found"),
    String(res.status),
  );
}
const noSlash = await get("/about");
if (BASE.includes("localhost"))
  warn("trailing slash redirect not checked on the local server");
else
  check(
    "/about → redirect to /about/",
    [301, 308].includes(noSlash.status) &&
      header(noSlash, "location").endsWith("/about/"),
    `${noSlash.status} ${header(noSlash, "location")}`,
  );

// ---------- Headers ----------
const home = await get("/");
const homeHtml = await home.text();
const hsts = header(home, "strict-transport-security");
check(
  "HSTS 1 year + includeSubDomains, no preload",
  /max-age=31536000/.test(hsts) &&
    /includeSubDomains/.test(hsts) &&
    !/preload/.test(hsts),
  hsts,
);
check("nosniff", header(home, "x-content-type-options").includes("nosniff"));
check(
  "Referrer-Policy",
  header(home, "referrer-policy").includes("strict-origin-when-cross-origin"),
);
check(
  "Permissions-Policy geolocation=(self)",
  header(home, "permissions-policy").includes("geolocation=(self)"),
);
check("X-Frame-Options DENY", header(home, "x-frame-options").includes("DENY"));
check(
  "CSP frame-ancestors 'none' (enforced)",
  header(home, "content-security-policy").includes("frame-ancestors 'none'"),
);
const ro = header(home, "content-security-policy-report-only");
const enforcing = header(home, "content-security-policy").includes(
  "default-src",
);
check(
  "CSP present (Report-Only or enforcing)",
  ro.includes("default-src") || enforcing,
);
if (ro)
  warn("CSP is still Report-Only (switch to enforcing after 0 violations)");
check(
  "HTML must revalidate",
  /max-age=0|no-cache|must-revalidate/.test(header(home, "cache-control")),
  header(home, "cache-control"),
);

const asset = homeHtml.match(/\/_next\/static\/[^"']+\.js/)?.[0];
const assetRes = asset ? await get(asset) : null;
check(
  "/_next/static/* immutable 1 year",
  /max-age=31536000/.test(header(assetRes ?? home, "cache-control")) &&
    header(assetRes ?? home, "cache-control").includes("immutable"),
  asset ?? "no script found",
);

const data = await get("/data/us/states.json", {
  headers: { Origin: "https://other-site.example" },
});
check(
  "/data/* 200 JSON",
  data.status === 200 && header(data, "content-type").includes("json"),
  String(data.status),
);
check(
  "/data/* X-Robots-Tag noindex",
  header(data, "x-robots-tag").includes("noindex"),
);
check(
  "/data/* no Access-Control-Allow-Origin",
  !data.headers.has("access-control-allow-origin"),
  header(data, "access-control-allow-origin"),
);
check(
  "/data/* Cross-Origin-Resource-Policy same-origin",
  header(data, "cross-origin-resource-policy") === "same-origin",
);
check(
  "/data/* cache 1 day (names not versioned)",
  header(data, "cache-control").includes("max-age=86400"),
  header(data, "cache-control"),
);

const og = await get("/og-image.png");
check(
  "OG image 200, cache 1 week",
  og.status === 200 && header(og, "cache-control").includes("max-age=604800"),
  header(og, "cache-control"),
);

if (IS_PAGES_DEV)
  check(
    "*.pages.dev: X-Robots-Tag noindex",
    header(home, "x-robots-tag").includes("noindex"),
  );

const trace = await get("/cdn-cgi/trace");
check(
  "/cdn-cgi/trace reachable (consent country check)",
  trace.status === 200 && /loc=/.test(await trace.text()),
);

const preLaunch = /<meta name="robots" content="noindex/.test(homeHtml);
if (preLaunch) warn("pre-launch noindex flag is ON (INDEXING_ENABLED = false)");
const gaInBuild = homeHtml.includes("/js/consent-init.js");
if (!gaInBuild)
  warn("GA is off in this build (no NEXT_PUBLIC_GA_ID at build time)");

// ---------- Browser: CSP on the tools, GA + consent ----------
await runBrowserChecks({ base: BASE, gaInBuild, check, warn });

console.log(fails ? `\n${fails} check(s) FAILED` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
