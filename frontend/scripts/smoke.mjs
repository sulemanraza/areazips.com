// Smoke test for a deployed AreaZips (Cloudflare Workers static assets) or the local build.
//
// Usage (from frontend/):
//   npm run smoke -- https://areazips-com.<account>.workers.dev
//   npm run smoke -- http://localhost:4173     (out/ served by tests/e2e/serve.mjs)
//
// HTTP checks here; browser checks (CSP violations on the tools, GA + consent)
// in smoke-browser.mjs. Prints PASS / FAIL / WARN lines; exit code 1 on any FAIL.
// Header values are not repeated here: the live response must equal what
// public/_headers says for that URL ("deploy == file"); the policy itself is
// unit-tested in tests/unit/headers.test.ts.
// Never sends data to Google Analytics: GA hits are blocked in the browser.

import { readFileSync } from "node:fs";
import { check, failCount } from "../tests/e2e/check.mjs";
import { headersFor, parseHeaders } from "./assets-headers.mjs";
import { runBrowserChecks } from "./smoke-browser.mjs";

const arg = process.argv[2];
if (!arg || !/^https?:\/\//.test(arg)) {
  console.error(
    "Usage: npm run smoke -- <url>  (e.g. https://areazips-com.<account>.workers.dev)",
  );
  process.exit(2);
}
const BASE = arg.replace(/\/+$/, "");
const HOST = new URL(BASE).host;
const IS_LOCAL = /^(localhost|127\.0\.0\.1)(:|$)/.test(HOST);
const IS_WORKERS_DEV = HOST.endsWith(".workers.dev");
/** Unknown URLs, and the 404 page's own addresses (sent on by public/_redirects). */
const WRONG_URLS = [
  "/no-such-page-smoke-test/",
  "/404",
  "/404/",
  "/404.html",
  "/_not-found/",
];
/** Page without its slash → permanent redirect, query string kept. */
const SLASH_REDIRECTS = [
  ["/about", "/about/"],
  ["/zip-codes/tx/houston?x=1", "/zip-codes/tx/houston/?x=1"],
];
const SITEMAP_BATCH = 8;
const RULES = parseHeaders(
  readFileSync(new URL("../public/_headers", import.meta.url), "utf8"),
);

/** Not a failure, but SR should know. */
const warn = (name, info = "") =>
  console.log(`WARN ${name}${info ? " – " + info : ""}`);
const get = (path, init = {}) =>
  fetch(BASE + path, { redirect: "manual", ...init });
const header = (res, name) => res.headers.get(name) ?? "";
/** content of <meta name="robots"> ("" when there is none). */
const robotsMetaOf = (html) =>
  html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
const today = () => new Date().toISOString().slice(0, 10);

/** Every header our _headers rules set (or remove) for `path` is live as written. */
async function checkHeaders(path) {
  const res = await get(path, {
    headers: { Origin: "https://other-site.example" },
  });
  const want = headersFor(RULES, HOST, path, false);
  const wrong = Object.entries(want)
    .filter(([name, value]) => header(res, name) !== value)
    .map(([name]) => `${name}: "${header(res, name)}"`);
  // CORS must be absent wherever our rules remove it (/data/*).
  if (!("Access-Control-Allow-Origin" in headersFor(RULES, HOST, path)))
    if (res.headers.has("access-control-allow-origin"))
      wrong.push("Access-Control-Allow-Origin present");
  check(
    `headers of ${path} match _headers`,
    res.status === 200 && wrong.length === 0,
    `${res.status} ${wrong.join(" | ")}`.trim(),
  );
  return res;
}

// ---------- robots.txt + sitemap: every URL answers 200 ----------
const robots = await get("/robots.txt");
const robotsText = await robots.text();
check("robots.txt 200", robots.status === 200, String(robots.status));
check("robots.txt names the sitemap", /Sitemap: https?:\/\//.test(robotsText));
check("robots.txt keeps /data/ out", robotsText.includes("Disallow: /data/"));

const sitemap = await get("/sitemap.xml");
const sitemapXml = await sitemap.text();
const paths = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
);
const lastmods = [...sitemapXml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(
  (m) => m[1],
);
check(
  "sitemap.xml 200",
  sitemap.status === 200 && paths.length > 0,
  `${paths.length} URLs`,
);
check(
  "sitemap.xml: every URL has a lastmod (YYYY-MM-DD, not in the future)",
  lastmods.length === paths.length &&
    lastmods.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today()),
  `${lastmods.length} lastmod for ${paths.length} URLs`,
);
const bad = [];
const notIndexed = [];
for (let i = 0; i < paths.length; i += SITEMAP_BATCH) {
  const batch = paths.slice(i, i + SITEMAP_BATCH);
  const answers = await Promise.all(batch.map((path) => get(path)));
  for (const [j, res] of answers.entries()) {
    if (res.status !== 200 || !header(res, "content-type").includes("html"))
      bad.push(`${res.status} ${batch[j]}`);
    // Since launch every sitemap page is indexable: meta robots index, follow
    // and no X-Robots-Tag noindex (except the Worker's own *.workers.dev host).
    const robotsMeta = robotsMetaOf(await res.text());
    const xRobots = header(res, "x-robots-tag");
    if (
      robotsMeta !== "index, follow" ||
      (!IS_WORKERS_DEV && xRobots.includes("noindex"))
    )
      notIndexed.push(`${batch[j]} (meta "${robotsMeta}" x "${xRobots}")`);
  }
}
check(
  `all ${paths.length} sitemap URLs 200 (HTML)`,
  bad.length === 0,
  bad.join(", "),
);
check(
  `all ${paths.length} sitemap URLs: robots index, follow`,
  notIndexed.length === 0,
  notIndexed.join(", "),
);
const llms = await get("/llms.txt");
check(
  "llms.txt 200 (text, links to the tools)",
  llms.status === 200 && (await llms.text()).includes("](http"),
  String(llms.status),
);

// ---------- 404 + trailing slash ----------
for (const path of WRONG_URLS) {
  const res = await get(path, { redirect: "follow" });
  const html = await res.text();
  check(
    `${path} → ends with status 404 and our 404 page (noindex)`,
    res.status === 404 &&
      html.includes("Page not found") &&
      robotsMetaOf(html).startsWith("noindex"),
    `${res.status} meta "${robotsMetaOf(html)}"`,
  );
}
// Permanent, query kept (out/_redirects from scripts/write-slash-redirects.mjs).
for (const [from, to] of SLASH_REDIRECTS) {
  const res = await get(from);
  check(
    `${from} → 301 to ${to}`,
    res.status === 301 && header(res, "location").endsWith(to),
    `${res.status} ${header(res, "location")}`,
  );
}

// ---------- Headers: live == public/_headers ----------
const home = await checkHeaders("/");
const homeHtml = await home.text();
const asset = homeHtml.match(/\/_next\/static\/[^"']+\.js/)?.[0];
if (asset) await checkHeaders(asset);
else check("a /_next/static/ script on the home page", false);
const data = await checkHeaders("/data/us/states.json");
check("/data/* is JSON", header(data, "content-type").includes("json"));
await checkHeaders("/og-image.png");
// HTML has no rule: Cloudflare's default must make browsers revalidate.
check(
  "HTML must revalidate",
  /max-age=0|no-cache|must-revalidate/.test(header(home, "cache-control")),
  header(home, "cache-control"),
);
// The Worker's own addresses (incl. preview URLs) must never be indexed.
if (IS_WORKERS_DEV)
  check(
    "*.workers.dev: X-Robots-Tag noindex",
    header(home, "x-robots-tag").includes("noindex"),
    header(home, "x-robots-tag"),
  );
// Since launch the CSP is enforced (one policy, no Report-Only copy).
check(
  "CSP enforcing (default-src + frame-ancestors), no Report-Only header",
  /default-src 'self'/.test(header(home, "content-security-policy")) &&
    /frame-ancestors 'none'/.test(header(home, "content-security-policy")) &&
    !home.headers.has("content-security-policy-report-only"),
  header(home, "content-security-policy").slice(0, 60),
);

const trace = await get("/cdn-cgi/trace");
const traceOk = trace.status === 200 && /loc=/.test(await trace.text());
// Only Cloudflare's network (and tests/e2e/serve.mjs) answers it, not wrangler dev.
if (IS_LOCAL && !traceOk)
  warn("/cdn-cgi/trace not answered locally (exists only on Cloudflare)");
else check("/cdn-cgi/trace reachable (consent country check)", traceOk);

const gaInBuild = homeHtml.includes("/js/consent-init.js");
if (!gaInBuild)
  warn("GA is off in this build (no NEXT_PUBLIC_GA_ID at build time)");

// ---------- Browser: CSP on the tools, GA + consent ----------
await runBrowserChecks({ base: BASE, gaInBuild, warn });

const fails = failCount();
console.log(fails ? `\n${fails} check(s) FAILED` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
