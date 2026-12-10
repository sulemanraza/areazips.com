# Handoff – Deploy (Cloudflare Workers static assets + GitHub)

| | |
|---|---|
| Route / scope | Hosting setup: `frontend/wrangler.jsonc`, `frontend/public/_headers`, `frontend/public/_redirects`, 404 handling, `npm run smoke`, `resources/docs/DEPLOY.md` |
| Status | SR created the Worker `areazips-com` (Workers Builds, Git-connected). Config pushed 2026-12-09; smoke test on `*.workers.dev` next. areazips.com not attached yet |
| Last updated | 2026-12-09, step 6 |

## What it does (plain English)
Cloudflare **Workers Builds** builds the site from GitHub (`main`) on every push (`npm run build` in `frontend/`) and runs `npx wrangler deploy`, which uploads `frontend/out/` as **static assets only** (no Worker script). Cloudflare reads `out/_headers` (security / cache headers) and `out/_redirects`, serves `out/404.html` with status 404 for every unknown URL and adds trailing slashes. `npm run smoke -- <url>` checks a deploy (or a local build) end to end.
History: first planned as Cloudflare Pages (SR 2026-12-08); SR created a Workers project instead (2026-12-09). The first Workers build failed because without `wrangler.jsonc` wrangler guessed "Next.js" and ran the OpenNext setup (a server) – fixed by `wrangler.jsonc`.

## Files
| File | Purpose |
|---|---|
| `frontend/wrangler.jsonc` | Worker `areazips-com` (= dashboard name), `compatibility_date`, `assets`: `./out`, `not_found_handling: "404-page"`, `html_handling: "auto-trailing-slash"`. No `main`: nothing runs as code |
| `frontend/public/_headers` | Security headers, CSP (enforcing since launch 2026-12-10), cache rules, `/data/*` rules, `*.workers.dev` noindex |
| `frontend/public/_redirects` | `/404`, `/404/`, `/404.html` → 301 `/page-not-found/` (a URL that does not exist), so they end with the 404 page + status 404 |
| `frontend/scripts/slash-redirects.mjs` + `write-slash-redirects.mjs` | postbuild (after `fix-404-pages.mjs`): one `/{page} /{page}/ 301` line per page folder in `out/` (has `index.html`), appended to `out/_redirects` under a marker (idempotent). Never the root, `404`, `cdn-cgi/*`, `_…` (Next.js) or names with a dot (files). Build fails above 2,000 rules (Cloudflare static redirect limit). Unit test `tests/unit/slash-redirects.test.ts` |
| `frontend/.nvmrc` | Node version for the build (`24`, same as local; `NODE_VERSION` build variable as backup) |
| `frontend/scripts/fix-404-pages.mjs` | postbuild (was `fix-404-robots.mjs`): one robots meta in `404.html`, deletes `out/404/` + `out/_not-found/` (would be 200 pages) |
| `frontend/scripts/assets-headers.mjs` | Reads `_headers` like Cloudflare (splats, `:placeholders`, host rules, `!` detach, joined values, Cloudflare defaults). Used by the test server, unit test, smoke test (was `pages-headers.mjs`) |
| `frontend/scripts/smoke.mjs` + `smoke-browser.mjs` | `npm run smoke -- <url>`: HTTP + browser checks (list below) |
| `frontend/tests/e2e/serve.mjs` | Local server sends the `_headers` headers and follows the exact-path `_redirects` rules (so e2e runs like Cloudflare, CSP Report-Only included) |
| `frontend/tests/e2e/check.mjs`, `visitor.mjs` | Shared, no side effects: PASS / FAIL printer (e2e + smoke); "real visitor" (webdriver off, own `/cdn-cgi/trace` answer), `GTAG_JS`, `GOOGLE_HOSTS`, `countryKnown` (consent suite + smoke) |
| `frontend/tests/unit/headers.test.ts` | Rules, limits (≤ 100 rules, ≤ 2,000 chars / line), exact CSP host list, cache, `/data/*`, `*.workers.dev`, `_redirects` for `/404` |
| `frontend/package.json` | postbuild: `fix-export-paths` → `fix-404-pages` → `write-slash-redirects`; devDependency `wrangler` 4.172.1 (exact): the build's `npx wrangler deploy` uses this pinned version, and `npx wrangler dev` works locally. npm skips workerd's postinstall (install-scripts policy) – `wrangler dev` still works |
| `resources/docs/DEPLOY.md` | Step by step for SR: Workers settings, security rules, launch day |

## Build on Cloudflare Workers Builds (checked 2026-12-09)
- Root directory `frontend`, build command `npm run build`, deploy command `npx wrangler deploy`, non-production branches `npx wrangler versions upload`. Workers Builds runs `npm clean-install` itself (package-lock.json). `NEXT_PUBLIC_GA_ID` is a **build** variable (Settings → Build → Variables and secrets), not a runtime variable.
- Needs only the repo + internet (npm, next/font downloads the Google fonts at build time). All data is in git (`frontend/public/data/`, `frontend/data/`, `frontend/assets/`: 1,150 files, same as on disk). Nothing reads `resources/` or `.env` files. Only env var: `NEXT_PUBLIC_GA_ID` (optional; without it GA is off).
- `prebuild` copies the MapLibre worker from `node_modules` (git-ignored `public/js/vendor/`); `fix-export-paths.mjs` does nothing on Linux.
- Limits (Workers static assets, free plan): max 20,000 files per version, 25 MiB per file. `out/` = 1,365 files (wrangler counts 1,417 entries incl. `_headers` / `_redirects` handling – far below); largest file 2.5 MB `maplibre-gl-dev…mjs`; largest data file `shapes/tx.json` 655 KB. Static asset requests are free and do not count as Worker requests.
- No Pages-only files: no `_routes.json`, no Pages Functions. `.wrangler/` (local state of `wrangler dev`) is git-ignored and ESLint-ignored.
- Clean clone test (2026-12-08): `git clone` → `npm ci` → `npm run build` in a fresh folder with no `.env`: OK.

## 404 and trailing slash (tested with `wrangler dev`, 2026-12-09)
- `not_found_handling: "404-page"` → every unknown URL gets `out/404.html` with **status 404**.
- `html_handling: "auto-trailing-slash"` would also answer `/404` with `404.html` and **status 200** (`/404/` and `/404.html` redirect there). `_redirects` sends all three to `/page-not-found/` (301) → 404 page + status 404. Next.js' `out/404/` and `out/_not-found/` are deleted after the build (`fix-404-pages.mjs`).
- `/about` → **301** to `/about/` (2026-12-09, SR): `auto-trailing-slash` alone answers **307** (temporary, cannot be changed); the generated `_redirects` rules run first and make it permanent. Cloudflare keeps the query string (`/about?x=1` → `/about/?x=1`, tested with `wrangler dev`). 29 rules today (every launch page except `/`); new states / cities get theirs automatically. URLs that are not pages (e.g. `/foo`) still get the 307 and then the 404 page.
- Smoke: `/no-such-page-smoke-test/`, `/404`, `/404/`, `/404.html`, `/_not-found/` → end with 404 + "Page not found"; `/about` → **301** `/about/` and `/zip-codes/tx/houston?x=1` → **301** `/zip-codes/tx/houston/?x=1` (also locally: `serve.mjs` follows `_redirects` and keeps the query).

## Headers (`_headers`)
Workers static assets use the same `_headers` format as Pages (wrangler dev: "Parsed 6 valid header rules"). Cloudflare adds by itself `Cache-Control: public, max-age=0, must-revalidate` (+ ETag); no CORS header by default. Our rules replace values; `! Access-Control-Allow-Origin` on `/data/*` stays as a guard in case Cloudflare ever adds one. A header set by 2 matching rules is joined with ", ", so each header has one rule only.

| Rule | Headers |
|---|---|
| `/*` | HSTS `max-age=31536000; includeSubDomains` (no `preload` – hard to undo, needs SR), `nosniff`, `strict-origin-when-cross-origin`, Permissions-Policy (`geolocation=(self)` near me, `fullscreen=(self)` map full screen, the rest `()`), `X-Frame-Options: DENY`, **enforced** CSP `frame-ancestors 'none'; object-src 'none'; base-uri 'self'` (frame-ancestors is ignored in Report-Only), **CSP Report-Only** (sources below) |
| HTML (no rule) | Cloudflare default `public, max-age=0, must-revalidate` |
| `/_next/static/*` | `public, max-age=31536000, immutable` (hashed names) |
| `/data/*` | `X-Robots-Tag: noindex`, `public, max-age=86400, stale-while-revalidate=604800`, `Cross-Origin-Resource-Policy: same-origin`, no CORS. **Names are not versioned** (`zips/tx.json`, `states.json` …) → no 1-year cache. To cache longer later: version in the name or a `?v=` query from the data date in `loaders.ts`, then `immutable` |
| `/og-image.png`, `/og/*` | `public, max-age=604800` (1 week) |
| `https://:worker.:account.workers.dev/*` | `X-Robots-Tag: noindex` – `areazips-com.<account>.workers.dev` and preview URLs `<version>-areazips-com.<account>.workers.dev` never compete with areazips.com. Not areazips.com (unit test); host rule checked with `wrangler dev` + a `Host:` header |

Nothing is production-only: every header works the same on `*.workers.dev` (HSTS there only covers that host and its sub-hosts, which are HTTPS anyway).

### CSP sources and why (2026-12-08; enforcing since launch 2026-12-10)
| Directive | Source | Why |
|---|---|---|
| `default-src` | `'self'` | Everything else only from our own site |
| `script-src` | `'self'` | Next.js chunks, `/js/theme-init.js`, `/js/consent-init.js` |
| | `'unsafe-inline'` | Next.js static pages carry ~20 inline `<script>` tags (RSC data, different per page and per build) + the GA init snippet from `@next/third-parties`. Hashes would need one rule per page, rebuilt every build, and break the 2,000-char line limit. Later idea: postbuild script that writes per-page hashes |
| | `https://www.googletagmanager.com` | gtag.js (GA4 with Measurement ID, never GTM) |
| | `https://static.cloudflareinsights.com` | Cloudflare Web Analytics beacon (injected at the edge with Web Analytics automatic setup) |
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
HTTP: robots.txt (200, sitemap line, `Disallow: /data/`), sitemap.xml + every URL 200 HTML, 5 wrong URLs (`/no-such-page-smoke-test/`, `/404`, `/404/`, `/404.html`, `/_not-found/`, redirects followed) → status 404 + our page, `/about` and `/zip-codes/tx/houston?x=1` → **301** with slash, query kept (also locally), headers of `/`, a `/_next/static/` script, `/data/us/states.json` and `/og-image.png` must equal what `public/_headers` gives for that host + path (`headersFor`; values are not repeated in the smoke test – the policy itself is in the unit test), `/data/*` with a foreign `Origin` → no CORS, HTML revalidates (Cloudflare default), `/cdn-cgi/trace` reachable (WARN only on localhost: `wrangler dev` has no trace); on `*.workers.dev` the noindex rule is part of the header compare, plus an own `X-Robots-Tag: noindex` check. Works against `npx wrangler dev` (http://127.0.0.1:8787) and `tests/e2e/serve.mjs`. Browser part opens each tool with `networkidle` (hydrated) before the street map click. Sitemap URLs: HEAD requests, 8 at a time. ~35 s locally. WARN lines: CSP still Report-Only, pre-launch noindex ON, GA off in build.
Browser (Playwright, `navigator.webdriver` = false like `consent.mjs`): 4 tools + Houston page, each with the street map + 3 zoom-ins → 0 CSP violations (event `securitypolicyviolation` + console for the worker). GA: US time zone + US country → gtag.js loads, no banner; DE time zone + DE country → banner, **no request to Google** before Accept, gtag.js after Accept. `/cdn-cgi/trace` is answered by the test (the real one would say Spain from SR's PC); **all GA hits are blocked** (`route.abort`), nothing reaches GA reports.
Negative test done: with `tiles.openfreemap.org` and GA removed from `connect-src` the smoke test fails on all 5 pages (it really sees violations).

## Decisions and why
- Cloudflare **Pages + GitHub integration** planned (SR 2026-12-08); SR created a **Workers project with Workers Builds** instead → `wrangler.jsonc` with static assets only, deploy command `npx wrangler deploy` run by Cloudflare (no deploy from Claude's PC) – SR 2026-12-09.
- CSP was **Report-Only** until the smoke test showed 0 violations live; on launch day (2026-12-10, DEPLOY.md part D) it became the one enforcing `Content-Security-Policy` (same sources + `frame-ancestors 'none'`), no Report-Only header. Smoke now fails on a Report-Only header, a missing `default-src` / `frame-ancestors`, or any sitemap page that is not `index, follow`; `INDEXING_ENABLED = true` in `lib/site.ts`. The WebKit suite no longer skips Safari's report-only console note.
- `'unsafe-inline'` in `script-src` (see table) – Next.js static export.
- `/data/*` keeps 1-day cache (names not versioned).

## Tests and checks
- `npm run check` green (368 Vitest incl. `headers.test.ts`, html-validate 0 errors).
- Full e2e: 28 suites green (local server sends the `_headers` headers); `textpages` also checks `/404/` and `/_not-found/` answer 404.
- /simplify 2026-12-09: shared `check.mjs` / `visitor.mjs`, header regexes compiled once per rule, smoke compares live headers to `_headers` (negative test: a changed cache value and a missing `! Access-Control-Allow-Origin` both FAIL), fewer fixed waits.
- Local production check: `node tests/e2e/serve.mjs out 4173` (serves `_headers` + `_redirects` like Cloudflare) + `npm run smoke -- http://localhost:4173`: all PASS (0 CSP violations on 5 pages, GA US / DE correct).
- Clean clone build: `git clone` → `npm ci` → `npm run build` with no `.env` file and empty `NEXT_PUBLIC_GA_ID`: OK, 1,365 files, no `out/404/`.

## Known issues / TODO
- Run `npm run smoke -- https://areazips-com.<account>.workers.dev` after the first green Workers build (DEPLOY.md part B).
- 2026-12-09 local check with `npx wrangler dev` (real Cloudflare asset handling): smoke all PASS (WARN: no `/cdn-cgi/trace` locally); `/404`, `/404/`, `/404.html` → 301 → 404; `/about` → 307; headers incl. host rule for `*.workers.dev` present.
- Switch CSP to enforcing after 0 violations (launch day).
- Add AdSense / CMP sources to the CSP when ads are turned on.
- HSTS `preload` only after SR agrees.

## How to change common things
- New third-party host: add it to the CSP line in `_headers`, to the list in `headers.test.ts` and to the table above; run `npm test` and `npm run smoke`.
- New cache rule: one rule per header (Cloudflare joins duplicates); check `headersFor()` in the unit test.
