> **Note (5 Dec 2026):** design parts of this brief are outdated. Colors are now the green design (`resources/docs/DESIGN.md`), fonts Plus Jakarta Sans + JetBrains Mono, icon "A" monogram. Pages, data and quality rules below still apply.

# AreaZips – build brief for Claude Code

Domain: **areazips.com** (registered on Cloudflare, Dec 2026)
Brand: **AreaZips** · Tagline: **Explore ZIP Codes. Map Your Area.**
Sub-line: *Free ZIP code radius maps, city lists and Excel export.*

Read this whole file first. Then read `resources/research/plan.md`. The folder `prototypes/` holds working HTML prototypes; `resources/scripts/` holds the data and page generators used to make them. Port them, don't start from zero.

---

## 1. What we are building
A free, fast, static US ZIP code toolkit for small businesses and normal users:
radius search, ZIP maps, distance, county lookup, and high-quality state and city ZIP pages.
Money: Google AdSense first. No login, no backend, no database server.

Positioning: a trusted **map + tool** site, not a ZIP lookup directory (lookup sites lost 70–80% of traffic to Google AI Overviews; tool and map pages did not).

## 2. Stack and hosting
- Next.js (App Router) with `output: "export"` (fully static), TypeScript, Tailwind CSS v4.
- Host: Cloudflare (Pages or Workers static assets) with custom domain `areazips.com`; `www` → apex 301.
- Free plan limit: **20,000 files per deploy**. Keep data in few, chunked files (by state), never one file per ZIP.
- All radius / distance / export work runs in the browser.
- Fonts with `next/font` (Inter + JetBrains Mono), self-hosted.
- Analytics: Cloudflare Web Analytics (cookie-free).

## 3. Quality bar (must pass before launch)
- W3C Nu validator: 0 errors. `html-validate`: pass.
- Lighthouse mobile: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100. CLS 0.
- Content width **1320 px**, side padding `clamp(16px, 4vw, 32px)`.
- Text never breaks inside words (`overflow-wrap: break-word; word-break: normal; hyphens: manual`), headings `text-wrap: balance`.
- Body 17px / line-height 1.65; min 14px on mobile; WCAG AA contrast.
- Keyboard usable, visible focus, skip link, `prefers-reduced-motion` respected.
- Keep the design tokens and look of `prototypes/` (colors, cards, map styles).

## 4. Pages for launch (about 22)
| Page | URL |
|---|---|
| Home – ZIP radius tool | `/` |
| US ZIP code map | `/zip-code-map/` |
| ZIP distance (single + bulk) | `/zip-code-distance/` |
| County by ZIP (single + bulk) | `/county-by-zip-code/` |
| Data sources | `/data-sources/` |
| State hub | `/zip-codes/` |
| 5 state pages | `/zip-codes/ca/`, `/tx/`, `/fl/`, `/ny/`, `/nj/` |
| 15 city pages | `/zip-codes/{st}/{city}/` – New York, Chicago, Dallas, Atlanta, Los Angeles, Orlando, Miami, Nashville, Las Vegas, Houston, Phoenix, Seattle, San Diego, Austin, San Antonio |
| About, Contact, Privacy, Terms | `/about/` etc. |

Later batches (only after Search Console shows >80% of these indexed): next 30 cities, remaining states, counties. Use `resources/research/city-ranking.csv` for order.

## 5. Data pipeline (`/scripts`, run locally, output to `/public/data` and `/data`)
Keep source, licence, version and download date for every file in `data/sources.json` (this also feeds `/data-sources/`).

1. **GeoNames US postal codes** – `https://download.geonames.org/export/zip/US.zip` (CC BY 4.0). City, state, county name + code, lat/lng.
2. **Census 2020 ZCTA**
   - Gazetteer file (ZCTA internal point, land/water area).
   - TIGER/Line ZCTA520 boundaries → simplify with mapshaper (about 10–15%, `keep-shapes`) → split per state and per city page. (Prototype used 2010 OpenDataDE shapes – replace.)
3. **ACS 5-year (latest release)** via Census API (free key): population `B01003_001`, median household income `B19013_001`, median age `B01002_001`, each with margin of error (`_M`). Label as "ZCTA estimate, ACS 5-year {years}".
4. **HUD-USPS ZIP–County crosswalk** (latest quarter, free HUD token) → county list per ZIP with **address share %**. Show separately from the Census ZCTA–county relationship file.
5. **ZIP type**: ZIP in GeoNames but not a ZCTA → "PO Box / unique" (point only). Try to find a free, licence-clean source to split PO Box vs Unique; if none, keep them combined and say so on `/data-sources/`.
6. Output: compact dictionary-encoded JSON (see `resources/scripts/make_data.py`), chunked by state for boundaries. Pre-compress is not needed (Cloudflare gzips/brotlis).

**Naming on the site (important):**
"ZIP code" = USPS 5-digit code · "2020 ZCTA boundary" = Census shape · "ZCTA population estimate" = ACS · "ZIP location" = GeoNames point.
Always note: *Map shapes are Census ZCTAs, not official USPS delivery areas.*

## 6. Radius tool (home) – features
Port `prototypes/radius-tool.html` + `resources/scripts/app.js`, then add:
- Center by ZIP, "City, ST", or "My location"; map click moves the center (street map mode).
- 1–3 rings, miles/km, slider + number input; rings stay ordered.
- **Several centers** (up to 10): each ZIP shown once, linked to the nearest center, one colour per center. (Phase 2: option "list under all matching centers".)
- **Three inclusion modes:** Center inside (default) · Any part inside · Entire ZIP inside. The last two need boundaries: load the state boundary chunks that intersect the search box, test polygon vs circle in the browser (e.g. `@turf/boolean-intersects` / `boolean-within`, or a small custom test).
- **Include/exclude** checkboxes per ZIP; exports use the current selection.
- State filter; tabs: Area ZIPs / PO Box & unique.
- Paste a ZIP list → distance to nearest center.
- Totals: ZIPs, cities, counties, states, population (sum of estimates, labelled).
- Exports: Excel (`xlsx`, ZIP as text so leading zeros stay), CSV, copy (comma / one per line), **Copy for Ads** (no PO Box ZIPs; check the exact bulk-location format in Google Ads and Meta help pages before building), KML, GeoJSON, **map image (.png)** with brand + data credit, **share link** (state in URL).
- Map: interactive **SVG map by default** (fast, no library); **street map (MapLibre + OpenFreeMap) only when the user clicks "Street map"**. Make the tile provider one config value (backup: PMTiles on Cloudflare R2).
- "Embed this map" snippet with a "Map by AreaZips" link.
- Data note under the tool (ZCTA vs ZIP; straight-line distance).

## 7. State and city pages
Port `prototypes/houston-tx.html` + `resources/scripts/make_city.py` + `resources/scripts/city.js` into Next.js page templates with `generateStaticParams`.
Each page must have real, page-specific data (no copy-paste text):
- Breadcrumb; H1 "{City}, {ST} ZIP Codes: Map and Full List"; answer box with counts and range.
- Fact cards (total, area, PO Box/unique, land area, largest ZIP, population).
- Interactive SVG ZIP map: click → smooth zoom, tooltip, drag, +/−/reset, Esc; PO Box ZIPs as dots; street map on demand.
- Search / filter / sort table: ZIP, type, county (with HUD share if split), sq mi, population, miles from center.
- Exports: Excel, CSV, copy, PNG.
- ZIP codes by county; nearby cities (links); radius tool link pre-filled; visible FAQ written from data; "Updated {month year}" + sources.
- State pages: same, plus county breakdown and links to its cities.
- If a page does not have enough real data, `noindex` it.

## 8. SEO
- Unique `<title>` and meta description per page; titles use action words (Map, List, Excel, "within X miles").
- Canonical (absolute, trailing slash), `sitemap.xml`, `robots.txt`, Open Graph.
- Schema: `WebApplication` on tools, `BreadcrumbList` on location pages, `FAQPage` allowed but do not expect rich results.
- Internal links: home ↔ tools ↔ states ↔ cities ↔ nearby cities.
- Homepage section/FAQ for "zip codes within 5 / 10 / 20 miles of me", "zip codes within a radius excel", "plot zip codes on a map free".

## 9. Legal, privacy, ads
- Footer on every page: "AreaZips is an independent ZIP code mapping tool. It is not affiliated with or endorsed by the USPS. ZIP Code™ is a trademark of the USPS." + "Data: GeoNames (CC BY 4.0), US Census Bureau, HUD. Map © OpenFreeMap, OpenStreetMap contributors."
- `/data-sources/` with licence links and versions.
- Privacy policy (analytics, AdSense cookies, no user accounts; searches stay in the browser).
- AdSense: reserve fixed-size ad slots (no CLS), never inside tool controls or between results and export buttons. Before showing ads to EEA/UK/Swiss visitors use a **Google-certified consent tool (CMP)** – AdSense's own "Privacy & messaging" is fine.
- Apply to AdSense after launch pages are live.

## 10. Launch checklist
1. Build data → build site → run validators + Lighthouse on home, one tool, one state, one city.
2. Deploy to Cloudflare, connect `areazips.com`, `www` redirect, HTTPS.
3. Google Search Console + Bing Webmaster Tools: verify, submit sitemap.
4. Cloudflare Web Analytics on.
5. Test exports on Windows Excel and Google Sheets (leading zeros).
6. Apply for AdSense.

## 11. Decision rules after launch
- Month 1: accuracy, indexing, errors. Month 2: impressions, queries.
- Month 3: if >80% location pages indexed → next batch; if "Crawled – currently not indexed" → pause pages, build tools.
- Month 6: under ~1,000 visits → find the cause (SEO / product / promotion) before stopping.

## 12. Phase 2 (not for launch)
Territory Builder (2–10 locations, side-by-side summary, multi-tab Excel), lasso/draw area, drive-time rings, full address search (needs a geocoder), ZIPs-by-income page, county pages, paid reports/data pack, API.
