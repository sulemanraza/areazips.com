# Handoff – Deploy (Cloudflare Pages + GitHub)

| | |
|---|---|
| Route / scope | Hosting setup: `frontend/public/_headers`, 404 handling, `npm run smoke`, `resources/docs/DEPLOY.md` |
| Status | Code ready. SR connects the repo in the Cloudflare dashboard (DEPLOY.md part A); areazips.com not attached yet |
| Last updated | 2026-12-08, step 6 |

## What it does (plain English)
Cloudflare Pages builds the site from GitHub (`main`) on every push and serves `frontend/out/`. Pages reads `out/_headers` for security / cache headers and serves `out/404.html` with status 404 for every unknown URL. `npm run smoke -- <url>` checks a deploy (or the local build) end to end. No wrangler, no CLI deploy (SR 2026-12-08).

## Files
| File | Purpose |
|---|---|
| `frontend/public/_headers` | Security headers, CSP (Report-Only), cache rules, `/data/*` rules, `*.pages.dev` noindex |
| `frontend/.nvmrc` | Node version for the Pages build (`24`, same as local; `NODE_VERSION` env var as backup) |
| `frontend/scripts/fix-404-pages.mjs` | postbuild (was `fix-404-robots.mjs`): one robots meta in `404.html`, deletes `out/404/` + `out/_not-found/` so `/404/` is a real 404 |
| `frontend/scripts/pages-headers.mjs` | Reads `_headers` like Pages (splats, `:placeholders`, host rules, `!` detach, joined values, Pages defaults). Used by the test server + unit test |
| `frontend/scripts/smoke.mjs` + `smoke-browser.mjs` | `npm run smoke -- <url>`: HTTP + browser checks (list below) |
| `frontend/tests/e2e/serve.mjs` | Local server now sends the `_headers` headers too (so e2e runs with the real CSP Report-Only) |
| `frontend/tests/e2e/check.mjs`, `visitor.mjs` | Shared, no side effects: PASS / FAIL printer (e2e + smoke); "real visitor" (webdriver off, own `/cdn-cgi/trace` answer), `GTAG_JS`, `GOOGLE_HOSTS`, `countryKnown` (consent suite + smoke) |
| `frontend/tests/unit/headers.test.ts` | Rules, Pages limits (≤ 100 rules, ≤ 2,000 chars / line), exact CSP host list, cache, `/data/*` |
| `resources/docs/DEPLOY.md` | Step by step for SR: dashboard, security rules, launch day |

## Build on Cloudflare Pages (checked 2026-12-08)
- Root directory `frontend`, framework preset **None** (not "Next.js": that one uses next-on-pages / a server), build command `npm run build`, output `out`. Pages runs `npm clean-install` itself (package-lock.json).
- Needs only the repo + internet (npm, next/font downloads the Google fonts at build time). All data is in git (`frontend/public/data/`, `frontend/data/`, `frontend/assets/`: 1,150 files, same as on disk). Nothing reads `resources/` or `.env` files. Only env var: `NEXT_PUBLIC_GA_ID` (optional; without it GA is off).
- `prebuild` copies the MapLibre worker from `node_modules` (git-ignored `public/js/vendor/`); `fix-export-paths.mjs` does nothing on Linux.
- Limits: `out/` = 1,365 files (Pages max 20,000); largest file 2.5 MB `maplibre-gl-dev…mjs` (max 25 MiB); largest data file `shapes/tx.json` 655 KB.
- Clean clone test: `git clone` → `npm ci` → `npm run build` in a fresh folder: see "Tests and checks".

## 404
- Pages: `404.html` at the root of the output → every unknown URL gets it with **status 404** (no SPA fallback).
- Next.js also wrote `out/404/index.html` and `out/_not-found/` → would be 200 pages at `/404/` and `/_not-found/`. `fix-404-pages.mjs` deletes both folders. Smoke: `/no-such-page-smoke-test/`, `/404/`, `/_not-found/` → 404 + "Page not found".
- Trailing slash: Pages redirects `/about` → `/about/` (308) because only `about/index.html` exists. Smoke checks it on Pages.

## Headers (`_headers`)
Pages adds by itself: `Access-Control-Allow-Origin: *`, `Cache-Control: public, max-age=0, must-revalidate`, `Referrer-Policy`, `X-Content-Type-Options`. Our rules replace those values; `! Access-Control-Allow-Origin` removes CORS on `/data/*`. A header set by 2 matching rules is joined with ", ", so each header has one rule only.

| Rule | Headers |
|---|---|
| `/*` | HSTS `max-age=31536000; includeSubDomains` (no `preload` – hard to undo, needs SR), `nosniff`, `strict-origin-when-cross-origin`, Permissions-Policy (`geolocation=(self)` near me, `fullscreen=(self)` map full screen, the rest `()`), `X-Frame-Options: DENY`, **enforced** CSP `frame-ancestors 'none'; object-src 'none'; base-uri 'self'` (frame-ancestors is ignored in Report-Only), **CSP Report-Only** (sources below) |
| HTML (no rule) | Pages default `public, max-age=0, must-revalidate` |
| `/_next/static/*` | `public, max-age=31536000, immutable` (hashed names) |
| `/data/*` | `X-Robots-Tag: noindex`, `public, max-age=86400, stale-while-revalidate=604800`, `Cross-Origin-Resource-Policy: same-origin`, no CORS. **Names are not versioned** (`zips/tx.json`, `states.json` …) → no 1-year cache. To cache longer later: version in the name or a `?v=` query from the data date in `loaders.ts`, then `immutable` |
| `/og-image.png`, `/og/*` | `public, max-age=604800` (1 week) |
| `https://:project.pages.dev/*` | `X-Robots-Tag: noindex` – the production `*.pages.dev` address never competes with areazips.com. Not areazips.com (unit test). Preview deploys (`<hash>.<project>.pages.dev`) get noindex from Pages |

Nothing is production-only: every header works the same on `*.pages.dev` (HSTS there only covers that host and its sub-hosts, which are HTTPS anyway).

### CSP sources and why (Report-Only, 2026-12-08)
| Directive | Source | Why |
|---|---|---|
| `default-src` | `'self'` | Everything else only from our own site |
| `script-src` | `'self'` | Next.js chunks, `/js/theme-init.js`, `/js/consent-init.js` |
| | `'unsafe-inline'` | Next.js static pages carry ~20 inline `<script>` tags (RSC data, different per page and per build) + the GA init snippet from `@next/third-parties`. Hashes would need one rule per page, rebuilt every build, and break the 2,000-char line limit. Later idea: postbuild script that writes per-page hashes |
| | `https://www.googletagmanager.com` | gtag.js (GA4 with Measurement ID, never GTM) |
| | `https://static.cloudflareinsights.com` | Cloudflare Web Analytics beacon (Pages injects it when Web Analytics is on) |
| `style-src` | `'self' 'unsafe-inline'` | CSS files + React `style` for dynamic positions (map transforms, tooltip) |
| `img-src` | `'self' data: blob:` | Icons, OG, inline SVG data URLs, map PNG export (canvas → blob) |
| | `https://*.google-analytics.com`, `https://*.googletagmanager.com` | GA4 fallback image hits |
| | `https://tiles.openfreemap.org` | Street map raster (natural earth) + sprite image |
| `font-src` | `'self'` | next/font self-hosted fonts (map glyphs come by fetch → connect-src) |
| `connect-src` | `'self'` | `/data/*` JSON, `/cdn-cgi/trace` (consent country check – no Cloudflare rule may block it) |
| | `https://*.google-analytics.com`, `https://*.analytics.google.com` | GA4 hits (`region1.google-analytics.com/g/collect`) |
| | `https://www.googletagmanager.com` | gtag.js follow-up requests |
| | `https://cloudflareinsights.com` | Web Analytics beacon posts (`/cdn-cgi/rum`) |
| | `https://tiles.openfreemap.org` | Street map style, vector tiles, fonts (glyphs), sprites (all on this one host; checked in the liberty style JSON) |
| `worker-src` / `child-src` | `'self' blob:` | MapLibre worker (`/js/vendor/`, blob: fallback) |
| `frame-src` `'none'`, `object-src` `'none'`, `media-src` `'none'` | – | We embed nothing |
| `manifest-src` `'self'`, `base-uri` `'self'`, `form-action` `'self'` | – | Our manifest; no `<base>`; the 404 search form posts to our own site |

Not in the list yet (add when built): AdSense + Google CMP (Privacy & messaging) domains.

## Smoke test (`npm run smoke -- <url>`)
HTTP: robots.txt (200, sitemap line, `Disallow: /data/`), sitemap.xml + every URL 200 HTML, 3 wrong URLs → 404 + our page, `/about` → `/about/` redirect (not on localhost), headers of `/`, a `/_next/static/` script, `/data/us/states.json` and `/og-image.png` must equal what `public/_headers` gives for that host + path (`headersFor`; values are not repeated in the smoke test – the policy itself is in the unit test), `/data/*` with a foreign `Origin` → no CORS, HTML revalidates (Pages default), `/cdn-cgi/trace` reachable; on `*.pages.dev` the noindex rule is part of the header compare, plus an own `X-Robots-Tag: noindex` check for every `*.pages.dev` host (preview hosts match no rule). Browser part opens each tool with `networkidle` (hydrated) before the street map click. Sitemap URLs: HEAD requests, 8 at a time. ~35 s locally. WARN lines: CSP still Report-Only, pre-launch noindex ON, GA off in build.
Browser (Playwright, `navigator.webdriver` = false like `consent.mjs`): 4 tools + Houston page, each with the street map + 3 zoom-ins → 0 CSP violations (event `securitypolicyviolation` + console for the worker). GA: US time zone + US country → gtag.js loads, no banner; DE time zone + DE country → banner, **no request to Google** before Accept, gtag.js after Accept. `/cdn-cgi/trace` is answered by the test (the real one would say Spain from SR's PC); **all GA hits are blocked** (`route.abort`), nothing reaches GA reports.
Negative test done: with `tiles.openfreemap.org` and GA removed from `connect-src` the smoke test fails on all 5 pages (it really sees violations).

## Decisions and why
- Cloudflare **Pages + GitHub integration**, no wrangler / CLI deploy; SR connects the repo – SR 2026-12-08.
- CSP **Report-Only** until the smoke test shows 0 violations on the live `*.pages.dev` build; then rename the header to `Content-Security-Policy` (merge with the enforced one) on launch day (DEPLOY.md part D).
- `'unsafe-inline'` in `script-src` (see table) – Next.js static export.
- `/data/*` keeps 1-day cache (names not versioned).

## Tests and checks
- `npm run check` green (368 Vitest incl. `headers.test.ts`, html-validate 0 errors).
- Full e2e: 28 suites green (local server sends the `_headers` headers); `textpages` also checks `/404/` and `/_not-found/` answer 404.
- /simplify 2026-12-09: shared `check.mjs` / `visitor.mjs`, header regexes compiled once per rule, smoke compares live headers to `_headers` (negative test: a changed cache value and a missing `! Access-Control-Allow-Origin` both FAIL), fewer fixed waits.
- Local production check: `node tests/e2e/serve.mjs out 4173` (serves `_headers` like Pages) + `npm run smoke -- http://localhost:4173`: all PASS (0 CSP violations on 5 pages, GA US / DE correct).
- Clean clone build: `git clone` → `npm ci` → `npm run build` with no `.env` file and empty `NEXT_PUBLIC_GA_ID`: OK, 1,365 files, no `out/404/`.

## Known issues / TODO
- Run `npm run smoke -- https://<project>.pages.dev` after SR's first deploy (DEPLOY.md part B).
- Switch CSP to enforcing after 0 violations (launch day).
- Add AdSense / CMP sources to the CSP when ads are turned on.
- HSTS `preload` only after SR agrees.

## How to change common things
- New third-party host: add it to the CSP line in `_headers`, to the list in `headers.test.ts` and to the table above; run `npm test` and `npm run smoke`.
- New cache rule: one rule per header (Pages joins duplicates); check `headersFor()` in the unit test.
