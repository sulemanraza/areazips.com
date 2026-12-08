# AreaZips – page specs (launch set)

Every page: Header, breadcrumb (not on home), H1, main content, data note, fixed ad slots, FAQ (where listed), CTA, Footer (links + USPS disclaimer + data credits). Preview file = how it should look and behave. Keywords: see `SEO-KEYWORDS.md`.

Legend: **[T]** title · **[D]** meta description · **[S]** schema

---
## 1. Home – ZIP radius tool · `/` · preview `01-home.html`
- [T] ZIP Code Radius Map – Find ZIP Codes Near Me | AreaZips (SR 2026-12-08)
- [D] Find every ZIP code within a radius of any ZIP or city. Free map, up to 10 centers, 3 inclusion modes, and export to Excel, CSV, KML or Google Ads.
- [S] WebApplication, FAQPage, (layout: WebSite, Organization)
- H1: Every ZIP code inside any radius, mapped in one click.
- Sections: hero (badge, lead, 4 checks) → **tool** (panel | totals | SVG map | results) → data note → ad → features (6) → comparison removed (no competitor claims) → near me (5–50 mi buttons) → use cases (5) → tool links (8) + 15 city pills → ad → FAQ (8) → CTA.
- Tool: centers (ZIP, "City, ST", My location, map click) up to 10; rings 1–3 with slider + number, ordered; miles/km; modes center / any part / entire (polygon test with boundary chunks); state filter; tabs Area / PO Box & unique; include/exclude per ZIP (map + table); paste list → nearest center; totals (ZIPs, cities, counties, states, population sum labelled); exports Excel (ZIP as text), CSV, copy comma, copy lines, Copy for Ads (no PO Box; check Google Ads + Meta formats first), KML, GeoJSON, PNG (brand + credits), share link (URL state), embed snippet ("Map by AreaZips" link).
- Map: SVG default; "Street map" loads MapLibre + OpenFreeMap on click; zoom +/−/fit, drag, wheel, **pinch on touch**, Esc reset, tooltip, legend, move-center mode.

## 2. US ZIP code map · `/zip-code-map/` · `02-zip-code-map.html`
- [T] US ZIP Code Map – Search ZIP Code Boundaries Free | AreaZips
- [D] Free interactive US ZIP code map. Search any ZIP, city or county, see ZIP code boundaries, color by population or land area, and download the ZIP codes in view.
- [S] WebApplication, BreadcrumbList
- H1: US ZIP code map: search and explore ZIP code boundaries
- Tool: search (ZIP / city / county), state select (loads that state's chunk), color by plain / population / land area / county (quantile legend), toggles labels + PO Box points, legend; map; side: detail card (ZIP, type, city, county, population, land, density, neighbors, links to radius/distance/county, copy) + "ZIPs in view" table + Excel/CSV/copy.
- Below: how to read the map (3), ZIP maps by state (5 cards) + city pills, FAQ (6), CTA.
- URL state: `#zip=77002` or `#q=Pasadena`.

## 3. ZIP code distance · `/zip-code-distance/` · `03-zip-code-distance.html`
- [T] ZIP Code Distance Calculator – Miles Between ZIPs | AreaZips
- [D] Free ZIP code distance calculator: the distance between ZIP codes in straight-line miles and km, for two ZIPs or a list of up to 1,000, with Excel export.
- [S] WebApplication, BreadcrumbList
- Tool: tabs Two ZIP codes / Bulk list. Single: from, swap, to (ZIP or city), units, result (big number, other unit, direction, both ends with city/county, link "all ZIPs within N miles", copy), mini map with line. Bulk: one pair per line or single ZIPs + "From" ZIP, up to 1,000 lines, table (from, to, city, mi, km, direction), Excel/CSV/copy. URL `?from=&to=`, `#bulk`.
- Below: example table "Distance from {popular ZIP}" (real data), uses (3), FAQ (6), CTA.

## 4. County by ZIP code · `/county-by-zip-code/` · `04-county-by-zip-code.html`
- [T] County by ZIP Code – Find Any ZIP's County | AreaZips
- [D] County by ZIP code lookup: the county and county FIPS code of any ZIP, with each county's share of addresses for split ZIPs. Free bulk lookup, Excel export.
- [S] WebApplication, BreadcrumbList
- Tool: tabs One ZIP / Bulk. Single: county, FIPS, state, **HUD address share** bars, **Census land share** bars (separate), other ZIPs in that county, links. Bulk: up to 1,000 ZIPs → ZIP, city, county, FIPS, share %, other counties; Excel/CSV/copy. URL `?zip=`, `#bulk`.
- Below: ZIP codes by county (cards, partial ZIPs marked *), why split (3), FAQ (6), CTA.

## 5. ZIP codes by state (hub) · `/zip-codes/` · `05-zip-codes-hub.html`
- [T] ZIP Codes by State – Maps and Full Lists | AreaZips
- [D] A list of ZIP codes by state: each state has a ZIP code map and a full list with city, county, land area and population that you can download to Excel.
- [S] BreadcrumbList
- Search box → `/zip-code-map/#zip=` or `#q=`; US tile map (live states linked, others "soon", not linked); A–Z list; city pills; FAQ (4); CTA.

## 6. State page · `/zip-codes/{st}/` (CA, TX, FL, NY, NJ) · `06-texas.html`
- [T] {State} ZIP Code Map & List – All {N} ZIP Codes | AreaZips; if over 60 characters "– {N} ZIP Codes", then "– {N} ZIPs" (`fitTitle` in `lib/seo.ts`, SR 2026-12-08)
- [D] {State} has {N} ZIP codes in {C} counties. See them on a map and in a full list with city, county, land area and population, and download to Excel. (140–160 characters, `fitDescription`)
- [S] BreadcrumbList, FAQPage
- H1: {State} ZIP codes: map and full list
- Answer box (count, area vs PO Box, range, counties, largest; New York: link line "Looking for New York City? {N} ZIPs in the 5 boroughs →" = launch city named after the state, SR 2026-12-08) → 6 fact cards → map (county colors) + list (search, type, county filter, sortable: ZIP, county + HUD split, sq mi, population, distance to biggest city) + Excel/CSV/copy/PNG → data note → ad → ZIPs by county (cards) → cities (launch city pages first, then all cities with counts) → ad → FAQ from data → updated + sources → CTA.
- Performance: large states (CA, TX ~2,000+ ZIPs) → render table rows virtualized or paginated (first 100 in HTML for SEO, rest on scroll); map loads simplified state chunk.

## 7. City page · `/zip-codes/{st}/{city}/` (15 cities) · `07-houston-tx.html`
- [T] {City} ZIP Code Map & List – All {N} ZIP Codes | AreaZips (same ≤ 60 rule; NYC: "NYC ZIP Code Map & List – …" from `short` in `launch.json`; SR 2026-12-08)
- [D] All {N} {City}, {ST} ZIP codes on a map and in a full list with county, land area and population. Downtown ZIP: {zip}. Filter, sort and download to Excel. (140–160; without a downtown ZIP: "… in {C} counties …")
- [S] BreadcrumbList, FAQPage
- Same template as state: answer box, 6 facts (total, area, PO/unique, land, largest ZIP, population), map (city ZIPs highlighted, others faded, city center dot; click → smooth zoom, tooltip, drag, +/−/reset, Esc; PO Box dots), list (miles from city center), exports incl. PNG, by county, **nearby cities** (links to existing city pages; others → map search), FAQ from data (count, largest, most people, counties, downtown ZIP, download), updated + sources, CTA to radius tool prefilled.
- Cities: New York NY, Chicago IL, Dallas TX, Atlanta GA, Los Angeles CA, Orlando FL, Miami FL, Nashville TN, Las Vegas NV, Houston TX, Phoenix AZ, Seattle WA, San Diego CA, Austin TX, San Antonio TX.
- City = ZIPs whose GeoNames place name is the city (document the rule on `/data-sources/`). If < 5 ZIPs or missing data → `noindex`.

Text page titles / descriptions: `PAGE_META` in `frontend/lib/seo.ts` (all descriptions 140–160, titles ≤ 60; unit test `seo.test.ts`). Data sources: "Data Sources – Where Our ZIP Code Data Comes From | AreaZips" (SR 2026-12-08).

## 8–12. Text pages
| Page | URL | Preview | Notes |
|---|---|---|---|
| Data sources | `/data-sources/` | 08 | Sources table (licence, version, date from `data/sources.json`), names glossary, limits, how to credit |
| About | `/about/` | 09 | Why, values, who (credit Suleman Raza – SR to confirm), disclaimer |
| Contact | `/contact/` | 10 | `mailto:` (mailbox to create), what to write, USPS note |
| Privacy | `/privacy/` | 11 | No accounts, searches in browser, Cloudflare analytics, AdSense + CMP, street map, rights, children, date |
| Terms | `/terms/` | 12 | Free use + credit, fair use, no guarantee, liability, not USPS, third-party, changes |

## 13. Also needed (no preview)
- `404` page: short message, search box, links to tools and states.
- `/llms.txt` (see `SEO-KEYWORDS.md` §5).
- `/embed/` view of the radius map (minimal chrome, "Map by AreaZips" link) – can be Phase 1.5.
- `sitemap.xml` (launch URLs only), `robots.txt`, `site.webmanifest`, OG image 1200×630 in the green brand.
