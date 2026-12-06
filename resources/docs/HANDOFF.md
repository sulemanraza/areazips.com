# AreaZips – handoff for Claude Code (5 Dec 2026)

## Where we are
| Phase | Status |
|---|---|
| Research + go decision | Done (GO with changes, medium risk). See `resources/research/plan.md`. |
| Domain | areazips.com on Cloudflare Registrar (bought 4 Dec 2026). |
| Brand phase (teal "Map teal", Ring pin logo) | **Replaced.** Do not use the old teal brand kit colors. |
| Design (frontend previews) | **Done and approved direction:** green "emerald" design, 12 HTML preview pages in `resources/previews/`. |
| Keyword check | Done 5 Dec 2026 with Semrush (US). See `resources/docs/SEO-KEYWORDS.md`. |
| Build (Next.js) | **Next step.** Start with Step 0 in `resources/docs/PLAN.md` after SR approves. |

## Final decisions
| Item | Decision |
|---|---|
| Name | AreaZips. Logo wordmark: **"AreaZips"** (no ".com") – SR decision 2026-12-05. |
| Tagline | Explore ZIP Codes. Map Your Area. |
| Look | Green design from the Gemini-made home page SR liked, fixed for contrast/bugs. Light gray-white background, white cards, dark ink, green accents, yellow only for Excel + map center. |
| Colors | `resources/design/tokens-green.json`. Primary green `#047857` (hover `#065F46`), map green `#059669`, ink `#090D16`, surface `#F8FAFC`, yellow `#F59E0B`. Dark theme included. |
| Fonts | Plus Jakarta Sans + JetBrains Mono (self-host with next/font). |
| Icon / favicon | "A" monogram, **variant 1 Classic dot** (`resources/design/favicon-a.svg` = `a-variants/a1-classic.svg`) – SR decision 2026-12-05. Same mark in favicon, header, footer, social. |
| Logo text | Plus Jakarta Sans 800, "AreaZips" in ink. |
| Map | Interactive SVG by default; street map (MapLibre + OpenFreeMap) only on click. Switching maps keeps center + zoom; Map PNG shows the area on screen – SR 2026-12-05. |
| Excel library | **write-excel-file** (loaded on click), not SheetJS `xlsx` 0.18.x (known vulnerabilities) – SR approved 2026-12-05, CLAUDE.md §3b updated. |
| Pages for launch | 12 templates → ~26 URLs (5 states, 15 cities). See `resources/docs/PAGES.md`. |

## What the previews are (and are not)
- `resources/previews/*.html` are **design + behavior references**, single files with inline CSS/JS and **demo data** (Houston area only, Voronoi shapes, fake population and county splits). Port the layout, components and logic; **replace all data** with the real pipeline.
- The JS in previews works (tested in Chrome): radius modes, multi-center, rings, exports (CSV, KML, GeoJSON, PNG, Excel via SheetJS), share link, paste list, map zoom/pan, tooltips, county splits, location tables. Reuse the logic in typed `lib/` modules.
- Known preview shortcuts to fix in the build: inline styles, Google-hosted fonts, demo data, the comparison table claims, `hello@areazips.com` mailbox not created yet.

## Files the owner may still upload
- `AreaZips-build-kit.zip` (older research chat: original RadiusZIP prototypes + Python scripts `make_data.py`, `make_city.py`, `app.js`, `city.js`). Useful for the data pipeline; the look is replaced by `resources/previews/`.
- `AreaZips-brand-kit.zip` (old teal brand) – **not needed** any more except the 92-icon set (`Icon.tsx` is in `resources/design/Icon.tsx`).

## Open items for SR
1. ~~Choose A-icon variant~~ → done: variant 1.
2. ~~Logo text~~ → done: "AreaZips".
3. Create mailbox `hello@areazips.com` (Cloudflare Email Routing, free) or give another email.
4. Census API key + HUD API token (after Step 0) → put in `resources/scripts/.env.local` as `CENSUS_API_KEY` and `HUD_API_TOKEN` (template `.env.example`). GitHub repo: done. Cloudflare auto-renew + WHOIS privacy.
5. Keep or remove the About page credit "Built by Suleman Raza" (LinkedIn).
6. Read Privacy/Terms text before launch (template, not legal advice).

## Secrets
| Name | Used by | Where |
|---|---|---|
| `CENSUS_API_KEY` | `resources/scripts/fetch_acs.py` (ACS 5-year via api.census.gov) | `resources/scripts/.env.local` |
| `HUD_API_TOKEN` | `resources/scripts/fetch_hud.py` (HUD-USPS crosswalk API) | `resources/scripts/.env.local` |
- `.env.local` is git-ignored and must never be opened, printed or logged; template without values: `resources/scripts/.env.example`. Check with `check_env.py` (prints only True/False).
- HUD returns **403 from Spain**: SR runs `fetch_hud.py` with a **US VPN**. On 403, do not change the code – ask SR to turn the VPN on.
- Never needed by `frontend/`.
- Keys are read with `dotenv_values` (not put into `os.environ`), so child processes such as mapshaper never get them. API errors show only the error type (no URL, no key).
- `.claude/settings.json` blocks Read/Edit/Write of `.env*` (incl. `.env.example`) and any Bash command containing `.env` – the names above are the reference.

## Build progress (Claude Code updates this after each page/module)
| # | Page / module | Status | Handoff file |
|---|---|---|---|
| 0 | Setup (Next.js, tokens, fonts, favicon, empty pages) | done 2026-12-05 | `handoff/00-setup.md` |
| 0 | Layout, header, footer, shared blocks | done 2026-12-05 | `handoff/01-layout-header-footer.md` |
| 1 | Data pipeline | done 2026-12-05 | `handoff/02-data-pipeline.md` |
| 2 | Home – radius tool | Part A + Part B done 2026-12-05 (embed view later) | `handoff/03-home-radius-tool.md` |
| 3 | ZIP code map | Part A done 2026-12-05 (Lighthouse to re-check on idle PC) | `handoff/04-zip-code-map.md` |
| 3 | ZIP code distance | done 2026-12-05 (Lighthouse ≥ 95 not reached in every run – see note) | `handoff/05-zip-distance.md` |
| 3 | County by ZIP | done 2026-12-05 (Lighthouse ≥ 95 not reached in every run – see note) | `handoff/06-county-by-zip.md` |
| 4 | Hub / state / city pages | not started | `handoff/20-…`, `21-…`, `22-…` |
| 5 | Text pages, SEO, sitemap, robots, llms.txt | not started | `handoff/30-…`, `40-…` |
| 6 | Checks + deploy | not started | `handoff/50-deploy.md` |

## Step notes
- **2026-12-05 Step 0 done.** Repo root is the git repo (`main`, origin GitHub). Static export works (35 pages), Lighthouse mobile 99–100 / A11y 100 / BP 100 / CLS 0 (SEO low only because `noindex` is on until launch). Windows-only Next.js 16.5 export bug worked around by `frontend/scripts/fix-export-paths.mjs`. **Next:** Step 1 data pipeline (needs Census + HUD keys).
- **2026-12-05 Step 1 done.** 40,977 ZIPs (33,642 area + 7,335 PO Box/unique) for 50 states + DC; ACS 2020–2024, HUD 2026 Q2; 156 files in `public/data`; validation passes. SR decisions applied: Census points for area ZIPs, New York City = 5 boroughs, city centers from GeoNames cities15000, CT note, data limits. Chicago center = manual override State & Madison (41.8819, −87.6278), marked in `sources.json`. /simplify + /code-review cleanup: launch list now in one file `frontend/data/us/launch.json` (site + pipeline). Data values unchanged, but **format changed**: city pages use `county_groups` (was `boroughs`); `zips/{st}.json` `counties` lists only primary counties and has its own index, separate from `county/{st}.json` (which keeps all counties + HUD/Census shares). validate.py now fails if ACS counts/dollars are not whole numbers. **Next:** Step 2 radius tool.
- **2026-12-05 Step 2 Part A done.** Home radius tool with real data: centers (ZIP, City/ST, location, map click, up to 10), rings 1–3, mi/km, 3 modes (shapes loaded for any/entire), state filter, Area/PO tabs, include/exclude, paste list, totals with ACS label, SVG map (zoom, drag, wheel, pinch, Esc, tooltip, legend, move center), share link; all home sections (comparison hidden, TODO). 71 tests, build, Playwright flow, no overflow 320–1920 light/dark, Lighthouse mobile Perf 93–100 / A11y 100 / CLS 0. **Next:** Step 2 Part B (exports, embed, street map).
- **2026-12-05 Step 2 Part A review.** SR fixes (share link wins, numbers from data, PO Box squares), /simplify cleanup, /code-review fixes (ocean point, error retry, no stale state list, rings keep duplicates + panel colors by size, paste distances follow centers, Esc only in map, "Austin TX", 999,600 → 1.00M). Loading split into `useSearchData.ts`. CLAUDE.md §9: exception for dynamic positions. 89 tests; Playwright 84 checks × 3 green. Not pushed. **Next:** Step 2 Part B.
- **2026-12-05 Step 2 Part B done.** Fixes: ZIP labels hide on collision (bigger/closer wins), results table fits ≥1280 px (City/County wrap), PO Box note in tab + FAQ. Exports from current tab/filter/exclusions: Excel (write-excel-file, ZIP as text, on click), CSV + copy lists (formula guard), Copy for Google Ads ("ZIP, State", 1,000 per paste) + Copy for Meta Ads (plain ZIPs – Meta format not verified, SR to test), KML, GeoJSON, map PNG with brand + credits. Street map (MapLibre 6 + OpenFreeMap) on click; worker copied to `public/js/vendor/`. Embed view **not built** (needs route-group split + frame headers) – later. 120 tests, Playwright 36/36. Lighthouse: busy PC, new = old build in same runs; re-check on idle PC. Not pushed. **Next:** SR review, then Step 3.
- **2026-12-05 Step 2 follow-ups (SR).** Hero button "ZIP codes near me" (location only on click, 10 mi, 3 decimals, scroll to results; denied/failed → "Location is off. Type a ZIP code or city instead." + focus on the center field). Comparison table deleted (no claims about other tools). One container for the whole site: `--container: 1440px` (was 1340), `--gutter`, long text `--measure: 720px`; header, tool, sections and footer edges equal at 360–1920 (light + dark). Copy for Google Ads in batches of 1,000 ("Copy batch 1 of 3"). Lighthouse mobile home ×3 (idle PC): Performance 97/95/96 → **median 96**, A11y 100, BP 100, CLS 0. 122 tests, Playwright 36 + 14 + 10 edge checks green. Not pushed.
- **2026-12-05 Shape detail + fixes.** Second shape level `public/data/shapes-detail/{zip3}.json` (891 files, full 1:500k detail, 19.9 MB gzip total, median 19 KB) + `index.json`; street map loads it from zoom 10, only files in view, max 300 KB gzip per view; light per-state shapes stay for the overview. Ring labels hide ZIP labels under them (SVG + PNG). Header solid (blur was dropped by the CSS minifier). Near-me button checked at 360 px light/dark. PAGES.md: comparison removed. 1,047 files in public/data. **Open for SR:** TIGER/Line full-resolution shapes (528 MB, follow every road, not clipped to water) only if wanted – see handoff 02.
- **2026-12-05 SR decisions + design tweaks.** No TIGER/Line full detail: keep the 1:500k shapes (clipped at the shoreline). SVG map now also draws detailed shapes when zoomed in (same loader + 300 KB limit as the street map); threshold `DETAIL_MIN_ZOOM` = 12 for both, so the default example (≈ zoom 10–11) stays on the light shapes and the first load does not grow. `--container` 1400px. Header logo 28px + wordmark 19px. Compact results table on desktop (≥1024px): "Harris" (exports keep "Harris County"), 14px text, 13px headers, "Mi"/"St" headers, 16px checkbox in a 24×24 click area, very long City/County names end with "…" (full name on hover); results column 410px; every row one line, no sideways scroll at 1280–1920 (10 test searches). Phones unchanged. 146 tests; Playwright all green. Not pushed.
- **2026-12-05 Map parity + collapsible panels.** Street map now looks and behaves like the SVG map through one shared `MapHandle` / `MapEvents` (hover outline both ways, tooltip, row zoom, exclude, PO squares, same buttons incl. new full screen, ring + ZIP labels, light/dark base map). New rule in CLAUDE.md: every map feature on BOTH maps. Reusable `PanelLayout` (left/right panels close to strips on ≥1024 px, remembered, map refits) – ready for the ZIP map page. Zoom numbers unified to MapLibre's scale; `DETAIL_MIN_ZOOM` 11. Playwright: same 13 checks on both maps 26/26, panels 19/19, all earlier suites green. Not pushed.

- **2026-12-05 Step 3 Part A: US ZIP code map done.** `/zip-code-map/` with real data: first view = state outlines only (`states-outline.json`, 8.1 KB gzip); search ZIP / "City, ST" / county / bare names (name index), `#zip=` / `#q=` links, state select loads one state, color by plain / population / land / county (quantile legend, "no data" grey, touching counties differ), labels + PO toggles, detail card (HUD split, density, neighbors, prefilled links, copy), "ZIP codes in view" + Excel / CSV / copy. **Shared map engine is now tool-neutral** (`lib/map/map-scene.ts` `MapScene` + paint tokens; radius tool uses `radiusScene`); selected-ZIP outline, state outlines, `onView` on both maps; quick zoom clicks now add up. New pipeline steps (run alone, no rebuild of old files): `build_neighbors.py` (51 files, 381 KB gzip), `build_outline.py`, `build_names.py` (26 files, max 12.8 KB gzip); `state_shapes` source in `sources.json`; `validate.py` pass. 210 Vitest, e2e 14 suites 322 checks (new `zipmap` 83, `edges` incl. this page). Lighthouse: A11y 100, BP 100, CLS 0; Performance 98 on the less busy run, other runs low because the PC was busy (game running) – **SR: re-run idle**. Not pushed. **Next:** Step 3 Part B (ZIP code distance).

- **2026-12-05 ZIP map fixes (SR):** right panel = tabs "ZIP details" / "ZIPs in view (N)" (full height, select → details, clear / Esc / state change → list); search box always shows the selected ZIP or group, cleared on state change; map key smaller + foldable on every map (radius too, remembered `az-map-key`); tool height 760 px; ZIPs in view use the exact map box. npm run check (210 Vitest), e2e 14 suites 349 checks. Lighthouse 3× (median): home 63, map 62 – benchmark index only 290–450 because `Polaris-Win64-Shipping` was still using ~7 cores; **re-run when it is fully closed**. Not pushed.

- **2026-12-05 Step 3 Part B paused (before /clear).** Done / left / open questions: `handoff/05-zip-distance.md`, `handoff/06-county-by-zip.md`. Also done before the pause: ZIP map bug fixes (Fit button, state fit, map controls, street style warnings, `replaceUrl`), `devcheck` suite; e2e 15 suites 401 checks green. **Lighthouse ≥ 90 for `/` and `/zip-code-map/` still not confirmed** (PC busy). Not pushed.

- **2026-12-05 Step 3 Part B done.** SR answers: distance example = nearest 12 ZIPs from 77002; copy table = tab-separated + header; county cards = one per launch state (Harris, Los Angeles, Miami-Dade, Kings, Bergen); county bulk = HUD address share only. County page built (single + bulk, HUD and Census land shares in separate lists, CT note, US-only `components/us/CountyShareBars.tsx`, map on both maps, click a ZIP = look it up). Shared `styles/tool-pages.css` for both pages (bulk mode widens the result panel to 540 px). Fix: "Runtime AbortError: signal is aborted without reason" in dev = MapLibre 6 `setData()` promise rejected when a newer update or closing the street map cancels it → `StreetMap.tsx` ignores only AbortError. npm run check green (246 Vitest); e2e 17 suites, 576 checks green (new `distance` 73, `county` 82; `edges` + `devcheck` include both pages). Screenshots: `frontend/tests/e2e/output/distance-*.png`, `county-*.png`. Not pushed.
  Lighthouse mobile, production build, 3 runs each (CPU idle, game closed; benchmark index still 773–2,402, VS Code active):

  | Page | Performance runs | Median | A11y | BP | CLS |
  |---|---|---|---|---|---|
  | `/` | 99 / 87 / 81 | **87** | 100 | 100 | 0 |
  | `/zip-code-map/` | 98 / 84 / 100 | **98** | 100 | 100 | 0 |
  | `/zip-code-distance/` | 89 / 80 / 98 | **89** | 100 | 100 | 0 |
  | `/county-by-zip-code/` | 80 / 82 / 90 | **82** | 100 | 100 | 0 |

  SEO 63 everywhere only because of the planned `noindex`. Low runs = high TBT (600–800 ms) in the same minutes on every page. Long-task check (4× CPU slow-down): county blocks 264 ms vs home 475 ms, so the county page is not heavier than home; both decode the Texas shapes (639 KB raw) after load. **Open:** ≥ 95 on every run is not confirmed. Next idea if it stays low on a fully quiet PC: load county map shapes only on demand (ZIP3 detail files, like the distance page) instead of the whole state file.

- **2026-12-05 Performance fix (SR): map shapes only when the map is on screen.** New `components/ui/useInView.ts` (IntersectionObserver, no look-ahead: on phones the maps start just below the first screen). County map: no more whole state file – only the ZIP3 detail chunks of the shown counties (`shapePrefixes` in `lib/map/county-scene.ts`, budget `DETAIL_MAX_KB`; 77083 → 770/772/773/774/775 ≈ 130 KB gzip), idle + map in view; dots until then. Distance: detail chunks only when the map is in view. Radius tool: state shapes only when the map is in view (any-part / entire mode still loads them at once – needed to count). Phone first view (412 px, local server, raw bytes): home data 225 KB (was 865), distance 219 KB (was 371), county 345 KB (was 980); Lighthouse total bytes county 1,863 → 1,225 KB, home 1,674 → 1,035 KB; first-load JS unchanged (173–185 KB gzip, no MapLibre / Excel). Lighthouse mobile 3× (VS Code open, benchmark index 988–1,539): county 98 / 91 / 92 → **median 92** (was 82), TBT median 313 ms (was 635); home 94 / 97 / 71 → **median 94** (TBT 191–276 ms; run 3 had benchmark 988, TBT 1,969). A11y 100, BP 100, CLS 0. `svgdetail` e2e: phone first view loads no shapes. npm run check (249 Vitest), e2e 17 suites 577 checks green. Not pushed.

- **2026-12-06 UX fixes (SR).** (1) Distance + county maps draw the US state outlines (`states-outline.json`, 8 KB, idle + map in view) as a light background under the ZIPs – SVG map only (`withStateOutlines`, scene flag `outlinesSvgOnly`); bulk distance fits all points + lines. (2) County cards: centered flex grid, 3 + 2 (≥ 1024 px), 2 + 2 + 1 (tablet), 1 column (≤ 640 px). (3) ZIP map US view: `US_BOX` = real lower-48 outline box, new `MapScene.homePadding` (US view 4% per side, `US_VIEW_PADDING`) → the 48 states fill the map width at 1280 / 1440, panels open or closed (e2e: ≥ 88%). npm run check (249 Vitest), e2e 17 suites 585 checks green. Lighthouse 92 / 94 accepted by SR; final check with PageSpeed after deploy (Step 6). Not pushed.

## Data rebuild rule (SR 2026-12-05)
- **Rebuild the data (`run_all.py`) at most once per quarter** (new ACS / HUD release), not for small code changes: `public/data/us/` is in git (shapes-detail alone ~50 MB) and every rebuild adds a full copy to the repo history.
- **Shapes stay the Census 1:500k cartographic file** (clipped at the shoreline). TIGER/Line full detail is not used (528 MB, not clipped to water).

## Phase 1.5 (after launch)
- **Embed view** `/embed/` + "Embed" snippet with a "Map by AreaZips" link (SR decision 2026-12-05). Needs: route-group split of `app/` so `/embed/` has no header/footer, `noindex`, and an exception to `X-Frame-Options: DENY` (CSP `frame-ancestors *` only for `/embed/*`).
- Meta Ads paste format: SR tests "Copy for Meta Ads" in Ads Manager.

## Notes for Step 4 (not built yet)
- **"Downtown ZIP" FAQ and similar answers:** use the nearest **area ZIP with population > 0** to the city center – not tiny building/government ZIPs (e.g. 30334, 92132, 98164, 75270). `nearest_zip_to_center` in `frontend/data/us/pages/*.json` is only a check value; compute the answer with this rule (SR decision 2026-12-05).
- **2026-12-05 Organization pass (pure moves, no feature/URL change).** `launch.json` → `frontend/data/us/` (pipeline `LAUNCH_FILE = BUILD_DATA / "launch.json"`; frontend via the registry `lib/data/country-launch.ts`, needed because client code uses the city list). `lib/` by purpose: `data/` (loaders = old `data.ts`, country, country-files, country-launch, build-data, topojson), `map/`, `search/`, `exports/`, `ui/`, `us/` (zip-input, county-name, locations); `site.ts`, `seo.ts`, `json-ld.ts` stay at `lib/`. `components/`: `map/` (shared map engine from `radius/`), `ui/` (+ Icon, JsonLd, AdSlot, Breadcrumbs, Cta, Faq), `layout/` (+ PanelLayout, usePanels); no `components/us/` yet (nothing US-only). `public/js/theme-init.js` + `public/js/vendor/` (MapLibre worker). Tests: `tests/unit/` (Vitest) + `tests/e2e/` (13 Playwright suites, `npm run test:e2e` after build, needs `playwright-core` dev dependency). `_headers`: `/data/*` noindex + cache, no CORS (unit test). CLAUDE.md §3c "Where new files go". Proof: 1,256 files in `out/` (only moved paths), 33 pages same canonical/title/meta/JSON-LD/text, data byte-identical, `validate.py` pass, npm run check (164 tests), e2e 13 suites 229/229 (all data requests 200, theme-init before paint, worker from `/js/vendor/`). Not pushed.

## Data scraping – later steps (SR 2026-12-05)
Our JSON is public by design (tools run in the browser) and cannot be fully hidden; make abuse harder, **never encrypt**. Done now: `/data/*` has `X-Robots-Tag: noindex` + cache header and no `Access-Control-Allow-Origin` (`public/_headers`, unit test `tests/unit/headers.test.ts`); no public file lists all data files except what the app needs (`states.json`, `zip3.json`, `shapes-detail/index.json`).
- **Step 5:** `robots.txt` → `Disallow: /data/` (page text is in the HTML, SEO not affected). Terms page: reuse of the data needs credit to AreaZips and the original sources.
- **Step 6 (Cloudflare):** hotlink protection / referer rule on `/data/*`, rate limit on `/data/*`, Bot Fight Mode – plus the CSP + HSTS TODO below.

## Notes for Step 6 (security headers – TODO, not built yet)
- **Content-Security-Policy** in `frontend/public/_headers`: allow only self + AdSense, Google CMP (Privacy & messaging), Cloudflare Web Analytics and OpenFreeMap tiles. Next.js static pages have inline `<script>` tags → test on a Cloudflare preview deploy (report-only first) before enforcing.
- **HSTS**: `Strict-Transport-Security: max-age=31536000; includeSubDomains` (add `preload` only after SR agrees – hard to undo).

## Other countries later (SR 2026-12-05)
- AreaZips may add other countries as subfolders (`/uk/`, `/ca/`). **US stays at the root – do not move it.** No `/us/` and no i18n routing now; just avoid choices that block it.
- Country is config, not hard-coded: `frontend/lib/data/country.ts` (`COUNTRY` + `LABELS` for ZIP code / state / county) and `COUNTRY = "US"` in `resources/scripts/config.py`. See CLAUDE.md §3c, ROADMAP.md.
- **2026-12-05 Future-proofing done.** US pages moved to `frontend/app/(us)/` (route group, not in the URL). Root `app/layout.tsx` (header + footer) kept as is – no layout split, so the 404 page still has header and footer. `not-found.tsx`, icons, `globals.css` at `app/` root (sitemap/robots come in Step 5, also at root; manifest is `public/site.webmanifest`). Existing code uses `COUNTRY` / `LABELS` (data folder, number locale, default unit, state/city paths, results table headers, export headers, "outside the data" message) – same values, no behavior change. Proof: `out/` has the same 1,256 files and URLs; only Next.js internal prefetch files carry the group code (`__next.!KHVzKQ.about.__PAGE__.txt`, `!KHVzKQ` = `(us)`) and build hashes changed; data/static files byte-identical; 33 HTML pages: canonical, title, meta, JSON-LD and text identical (no sitemap/robots yet, Step 5). `fix-export-paths.mjs` handles the new names (31 folders). npm run check green (162 tests), Playwright 11 suites 203/203 + `routegroup.mjs` 16/16 (404 with header/footer, soft navigation, no 404 prefetch). Not pushed.
- **2026-12-05 Data folders by country.** Data moved (byte-identical, `git mv`): `frontend/public/data/us/` (zips, county, shapes, shapes-detail, states.json, zip3.json) and `frontend/data/us/` (pages, sources.json). `frontend/data/us/launch.json` stays at `frontend/data/` (shared launch list). Paths only from `COUNTRY`: `lib/data/country.ts` (`dataDir`, `DATA_URL_BASE`, `PUBLIC_DATA_DIR`, `BUILD_DATA_DIR`), build-time/test reads via `lib/data/country-files.ts` (Node only); pipeline `COUNTRY_DIR` in `config.py` (`PUBLIC_DATA`, `BUILD_DATA`); `validate.py` counts all files under `public/data/` (all countries share one deploy). No component moved (none is US-only yet); rule in CLAUDE.md §3c: US-only parts → `components/us/`. Pipeline scripts not moved (ROADMAP: another country → `resources/scripts/{cc}/`). Proof: 1,256 files in `out/` (same, data under `/data/us/`), 33 pages same canonical/title/meta/JSON-LD/text, `validate.py` pass (40,977 ZIPs), npm run check (162 tests), Playwright 11 suites 203/203 + routegroup 16/16 + `datareq.mjs` 8/8 (31 data requests all 200 from `/data/us/`, incl. shapes-detail). Scratch suites `maps.mjs` and `svgdetail.mjs` updated to the new path. Not pushed.
