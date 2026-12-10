# Handoff – Home page radius tool (Step 2, Part A)

| | |
|---|---|
| Route / scope | `/` – `frontend/app/page.tsx`, `components/radius/*`, `components/home/*`, `lib/` tool modules |
| Status | Part A + Part B done, SR follow-ups done (hero near-me, no comparison, 1440 container, Google Ads batches) · Embed = Phase 1.5 |
| Last updated | 2026-12-05, step 2 part B (exports, street map, label collisions, table width, PO Box note) |

## What it does (2–4 lines, plain English)
The home page radius tool with real data: type a ZIP, "City, ST", use your location or click the map (up to 10 centers), set 1–3 rings in miles or km, choose how ZIPs count (center / any part / entire), filter by state, and remove single ZIPs. Totals, a sortable results table (Area / PO Box & unique tabs), an interactive SVG map (optional street map), a paste-list distance check, exports (Excel, CSV, copy lists, Google Ads / Meta Ads lists, KML, GeoJSON, map PNG) and a share link. Plus all other home sections from the preview.

## Files
| File | Purpose |
|---|---|
| `app/page.tsx` | composes hero, tool, data note, ads, sections, FAQ (+ FAQPage JSON-LD), CTA, WebApplication JSON-LD |
| `components/radius/RadiusTool.tsx` | client root: reducer state, center lookup, share link, "my location", near-me event |
| `components/radius/useZipSearch.ts` | computes hits (split Area/PO), rings, colors, nearby ZIPs, status + message |
| `components/radius/useSearchData.ts`, `useAsyncValue.ts` | loading steps: `useStatesNear` (sync from states.json), `useZipList`, `useShapes`; each value tied to its key, failed loads retried on the next input |
| `components/radius/ToolPanel.tsx`, `CenterFields.tsx`, `RingControls.tsx`, `SearchOptions.tsx`, `PastePanel.tsx` | left panel |
| `components/radius/ResultTotals.tsx`, `ToolResults.tsx`, `ResultsTable.tsx` | totals, tabs (PO tab note), table |
| `components/radius/ExportBar.tsx`, `useExports.ts` | export + share buttons; one small handler per export (`ACTIONS`), `data-status` / `data-kind` on `.exports-box` |
| `components/map/StreetToggle.tsx`, `StreetMapLayer.tsx`, `StreetMap.tsx` | "Street map" switch; data + `React.lazy`; MapLibre map (loaded on click only) |
| `components/map/ZipMap.tsx` | map area shared by BOTH maps: one set of buttons, tooltip, hover, click, Esc, full screen; talks to the active map only through `MapHandle` |
| `components/map/mapHandle.ts` | `MapHandle` (zoomBy, fitHome, showZip) + `MapEvents` (onHover, onTapZip, onPickPoint) – the contract both maps implement |
| `components/map/SvgMap.tsx`, `MapLayers.tsx`, `useMapView.ts`, `useSvgDetail.ts` | SVG map (default): drawing, zoom/pan/pinch, detail shapes |
| `components/map/StreetMapLayer.tsx`, `StreetMap.tsx`, `streetLayers.ts` | street map: data + MapHandle, MapLibre lifecycle/events, layers styled like the SVG map |
| `components/map/MapControls.tsx`, `MapLegend.tsx`, `MapTooltip.tsx` | buttons (incl. full screen), key, tooltip |
| `lib/map/map-style.ts` | pin path, PO square size, label sizes, `LABEL_MIN_ZOOM` – shared by both maps and the label collision math |
| `lib/ui/browser-prefs.ts` | `prefersReducedMotion()`, `cssVars()` (theme tokens) |
| `components/radius/ResultRow.tsx` | one memoized table row (hover re-renders only the rows that change) |
| `components/layout/PanelLayout.tsx`, `usePanels.ts`, `useFullscreen.ts`, `styles/tool-layout/` | reusable collapsible 3-area layout (for the ZIP map page too), full screen + "size settled" helper |
| `components/ui/Tabs.tsx`, `Toast.tsx`, `Segmented.tsx` | reusable tabs (arrow keys), toast (`role="status"`), pill radio group (rings, units) |
| `components/home/HomeHero.tsx`, `HomeSections.tsx`, `NearMe.tsx`, `content.ts` | hero, features, use cases, tool links + city pills, near-me buttons, texts |
| `components/home/NearMeButton.tsx` | shared "near me" button (hero + near-me section): sends `NEAR_ME_EVENT` with miles |
| `lib/search/geo.ts` | distance (haversine), units, flat geometry, bounds |
| `lib/search/inclusion.ts` | `findZipsInRadius` (3 modes, rings, nearest center), `nearestCenter`, `ZipRecord` type |
| `lib/us/zip-input.ts` | `parseQuery`, `parseZipList`, messages (UX-RULES §1), `closestZipNumber` |
| `lib/search/url-state.ts` | share link `encodeShareState` / `decodeShareState` (strict) |
| `lib/data/loaders.ts` | the only data loader (states, zip3, state ZIPs, shapes) with in-memory cache |
| `lib/data/topojson.ts` | small TopoJSON → polygons reader (no library) |
| `lib/search/centers.ts` | text → map point (ZIP, City/ST, lat/lng) |
| `lib/search/tool-state.ts` | reducer with every user action |
| `lib/map/map-view.ts`, `lib/search/totals.ts`, `lib/search/sort-hits.ts` | projection/viewBox math, totals + formats (count, population, distance), table sort |
| `lib/search/search-view.ts` | pure helpers on hits: state filter + options, Area/PO split, nearby ZIPs, color classes |
| `lib/data/build-data.ts` | build-time facts (ACS label, ZIP count, state names) |
| `lib/exports/export-rows.ts` | rows for every export (included ZIPs of the current tab, nearest first), header, notes, file names |
| `lib/exports/export-text.ts` | CSV (BOM, formula-injection guard `safeCell`), comma / line lists, Google Ads + Meta Ads lists, KML, GeoJSON |
| `lib/exports/export-excel.ts` | .xlsx sheets (ZIP column = text cells, format `@`) + `makeExcelBlob` (write-excel-file loaded on click) |
| `lib/exports/download.ts`, `lib/map/map-png.ts` | save a Blob; SVG map → PNG with footer (A icon, "Map by AreaZips", summary, credits) |
| `lib/map/map-labels.ts` | `pickLabels`: hides colliding ZIP labels (bigger, then closer ZIP wins) |
| `lib/map/street-map-data.ts` | GeoJSON for the street map (shapes, points, rings, centers) |
| `scripts/copy-vendor.mjs` | copies the MapLibre worker to `public/js/vendor/` (git-ignored) before dev/build |
| `lib/exports/clipboard.ts`, `lib/search/geolocation.ts`, `lib/ui/events.ts` | small browser helpers |
| `styles/radius.css` (radius only), `tool-layout/` (shared: map, tables, exports), `home.css` | ported preview styles (brand tokens) |
| `tests/geo, inclusion, zip-input, url-state, topojson, map-totals, tool-state, exports, map-labels-street .test.ts` | Vitest |

## Data it uses
- Browser: `public/data/states.json` (bbox → which state chunks), `zip3.json` (ZIP → state chunk), `zips/{st}.json` (zip, type, place, county, lat, lng, land, pop), `shapes/{st}.json` (TopoJSON).
- Build: `data/sources.json` (ACS label "ACS 5-year 2020–2024"), `states.json` (total 40,977 ZIPs, state names).

## How it works (key logic only)
- `statesNear()` picks the state files whose box touches any circle (+ map context), so a 10-mile search in Houston loads only `tx`.
- Modes (`zipInCircle`): center = ZIP location within radius; any part = shape touches circle (box pre-check, then point-in-polygon + edge distance); entire = all corners inside. PO Box / unique ZIPs always use their point.
- A ZIP inside several circles is listed once under its nearest matching center; `ringIndex` = smallest ring that includes it.
- Shapes: loaded **immediately** for any part / entire (needed to count); in center mode they load **in idle time only to draw the map** (and only if ≤ 4 states). Above 2,500 area ZIPs the map draws points.
- "City, ST": average of that city's area ZIP locations in the state. A bare city name works only for launch cities ("Houston"); else "Add the state".
- Map: one path string per drawn ZIP (cached per projection + result set), viewBox changes only on pan/zoom; wheel, drag, two-finger pinch, one-finger pan, buttons (250 ms ease, jump with reduced motion), Esc = fit + cancel move-center. Click a ZIP = exclude/include. Table: checkbox, click ZIP = zoom map to it (`ZipMapHandle.showZip` via ref), hover = outline on map.
- Freshness: state codes are worked out in the same render as the centers, and every loaded value belongs to its key, so a moved center never searches the old state's list (no false "0 found"). A point with no state file near it (ocean) → status ready, 0 hits, "This point is outside the US ZIP data." A failed load shows the data error; any next input (mode, center, ring) retries it.
- Rings: equal values are kept (no ring disappears); panel ring colors use the sorted rank (`ringRanks`), like the map. Slider min/step = `RADIUS_MIN`/`RADIUS_STEP`.
- Esc resets the map only when focus is inside the map (a click focuses it, `tabindex=-1`) or in move-center mode.
- "City ST" / "City State" without a comma works (`splitTrailingState`); if that city is not found it falls back to the old rules.
- Paste list keeps only the looked-up records; distances and nearest center are recomputed from the current centers (`pasteRows`).
- Share link: `#c=77002|Austin%2C%20TX&r=5,10&u=mi&m=center&s=tx&x=77003&t=po`; `#tool` and other hashes are ignored. A share link **always overrides** the 77002 example (`startQueries` in `lib/search/tool-state.ts`); a link without valid centers gives one empty field.
- PO Box / unique ZIPs: **small squares** in their own neutral color `--map-pobox` (light `#334155`, dark `#CBD5E1`), square in the legend too – not a ring/center color, clear without color.
- **ZIP labels (Part B):** shown only when zoomed in; `pickLabels` keeps a label only if its 40×15 px box is free (greedy, bigger land area first, then closer to a center; grid buckets keep it fast). Zooming in shrinks the boxes in map units, so hidden labels come back.
- **Ring labels block ZIP labels** (2026-12-05): `ringLabelObstacles` gives a box per ring label ("10 mi"); `pickLabels` never keeps a ZIP label under it. Same in the Map PNG (it copies the SVG).
- **Detailed shapes on the street map** (2026-12-05): `StreetMap` reports zoom + visible box after every move; `useDetailShapes` loads `shapes-detail/index.json` once and, from zoom `DETAIL_MIN_ZOOM` = 10, the ZIP3 files in view (each once, cached in `lib/data/loaders.ts`) if they add up to ≤ `DETAIL_MAX_KB` = 300 KB gzip. Detailed polygons replace the light ones for those ZIPs; zoomed out the light shapes are used again. The SVG map always uses the light shapes. `data-detail` on `.street-map` = number of detail files in use (tests).
- **Detailed shapes on the SVG map** (2026-12-05): `useSvgDetail` turns the viewBox into a web-map zoom + box (`svgMapView` in `lib/map/map-view.ts`), then uses the same `useDetailShapes` loader and 300 KB limit; detail polygons replace the light ones only for drawing (counting ZIPs never changes). `DETAIL_MIN_ZOOM` = 12 for both maps: the default 77002 / 10 mi view is zoom ≈ 11.1 (1440 px) / 10.3 (390 px), so the first load stays light; 2–3 "Zoom in" clicks load 770/774/775 (≈ 150–260 KB raw). `data-detail` on `.zmap`.
- **Compact results table** (desktop ≥1024px, SR 2026-12-05): 14px text, 13px headers, row padding 3px, county without its ending (`splitCountyName` in `lib/us/county-name.ts`: County, Parish, Borough, Census Area, City and Borough, Municipality, Planning Region; Virginia "… city" kept), headers "Mi" / "St" (button name stays "Miles" / "State"), 16px checkbox inside a `label.cb-hit` 24×24 click area, City max 128px / County max 92px with "…" and the full name in `title`. Results column 410px (was 390). Phones keep 18px checkboxes, 8px padding, full county names, scroll inside the box.
- **Both maps behave the same** (SR 2026-12-05, CLAUDE.md rule): `ZipMap` owns the buttons (zoom in/out, fit, move-center, full screen – same place and style), tooltip, Esc and the shared hover state (`hoverZip` in RadiusTool: table row hover → map outline, map hover → `tr.hl` + tooltip, row kept in view inside the table box). Street map: hover outline via MapLibre feature-state (`promoteId: zip`, no re-render), PO Box squares and center pins as canvas-drawn icons (same sizes/paths as the SVG), fill strength per ring like the SVG `--mix`, excluded = `--map-excluded` + zip-line edge, ZIP labels (from zoom 9.5) and ring labels in symbol layers (ring labels in the higher layer, so ZIP labels under them are hidden by MapLibre's collision), no MapLibre controls except the attribution (always open, bottom left; note + switch move above it). Dark site theme → OpenFreeMap "dark" style (`STREET_MAP_STYLES`), switching theme reloads the style and the overlay.
- **One zoom scale:** `svgMapView` uses MapLibre's 512 px world, so `data-zoom` and `DETAIL_MIN_ZOOM` (now 11) mean the same on both maps; the default 77002 view is 9.3–10.1 (light shapes).
- **Collapsible panels** (SR 2026-12-05, ≥1024 px): `PanelLayout` grid with `--split-left/right`, closed side = 44 px strip with "Show controls" / "135 ZIPs" (vertical text; at 1024–1200 px the results sit under the map, so it is a bar). "Hide" tabs sit on the map's edges (never over panel content), real buttons with `aria-expanded` / `aria-controls`; focus moves to the partner button. 250 ms grid animation (none with reduced motion). State in localStorage `az-panels-tool` (try/catch); phones ignore it. After a change `ZipMap` waits until its size settled (`whenSizeSettles`) and refits the active map; same after full screen.
- **Full screen:** button under the map buttons (hidden without the Fullscreen API), full screen on `.mapbox` so both maps, tooltip and buttons go with it; Esc leaves (browser) and the map refits.
- **Shared camera (SR 2026-12-05):** `MapHandle.getCamera/setCamera` (center + web-map zoom, `lib/map/map-view.ts` `cameraOfView`/`viewOfCamera`). Street map opens at the SVG map's camera; turning it off puts the SVG map at the street map's camera. The panel/full-screen refit no longer runs on a map switch (`active` via a ref). **Map PNG** = the area on screen: with the street map on, the SVG map first jumps to the street camera (`ZipMap.getPictureSvg`). The PNG has no street tiles (SVG style); no footer note added.
- **Location failed + controls closed (SR 2026-12-05):** `PanelLayout` `panelsRef.show("left")` (flushSync) opens the panel, then the center field gets focus with `preventScroll`; toast as before.
- **No base shapes → no detail on either map** (SR 2026-12-05): the street map passes `shapes ? view : null` like the SVG map.
- Playwright `camera.mjs` 11/11 (both switch directions, PNG with street on/off, location failure from hero + results buttons, 5-state search zoomed past 11 on both maps).
- **Panels never move the page** (SR 2026-12-05): the focus move after a toggle uses `preventScroll`, and scroll anchoring is off (`html[data-hold-scroll]`) for 600 ms while the grid animates.
- **Fixed label size on the SVG map** (SR 2026-12-05): labels, pins and PO squares keep the same pixel size at every map size and zoom, like the street map. When the map box changes size (panels, full screen), `useMapView` keeps the center and zoom and shows more or less area (`resizeView`), and `scale` uses the tighter side of the box (`unitsPerPx`), so text never shrinks, even before the refit. Playwright `labelsize.mjs` 5/5 (normal = panels closed = full screen = after zoom = after leaving full screen: ZIP 11 px, ring 12 px).
- **Header** is solid (`--surface-raised`): the old 86% background + blur showed content through, because the CSS minifier dropped the unprefixed `backdrop-filter` (only `-webkit-` was left, which Chrome ignores).
- **Results table width:** see "Compact results table" (replaced the earlier word-wrap rule).
- **PO Box tab note:** "PO Box and unique ZIPs have no area. Their location is approximate…" above the PO table; same idea in the FAQ answer.
- **Exports (Part B):** all made in the browser from `buildExportRows` = included ZIPs of the **current tab** after the state filter, nearest first. Ad lists always use the included **area** ZIPs (never PO Box). Columns: ZIP, Type, City, State, County, County FIPS, Distance (unit), Nearest center, ZCTA population estimate. File names `areazips-{zip|city-st|area}-{largest ring}{unit}[-po-box].{ext}`.
  - Excel: write-excel-file 4.1.1 (`write-excel-file/universal`, MIT, only dependency fflate), `import()` on click. ZIP cells are `type: String` + format `@` → stored as shared strings (`t="s"`), so 01001 stays 01001. Second sheet "About" (search, ZCTA note, straight-line, ACS label, sources, USPS disclaimer).
  - CSV: UTF-8 BOM, CRLF, RFC 4180 quoting; `safeCell` puts `'` before text starting with = + - @ tab CR (also used for Excel text cells).
  - Copy for Google Ads: one `ZIP, State name` per line (Google's own example "94103, California"), toast warns above 1,000 lines (Google limit per paste). Copy for Meta Ads: plain ZIP per line (choose United States) – Meta's bulk-paste format could not be read on Meta's help page (see Decisions).
  - KML (Polygon / MultiGeometry with holes, Point for PO Box or missing shape) and GeoJSON (RFC 7946). In center mode shapes come from the idle map load; if not loaded yet, ZIPs are points.
  - Map PNG: copies the SVG as the user sees it (computed colors written on the elements), 1600 px wide, footer with the A icon (`/icon.svg`), "Map by AreaZips", areazips.com, "N ZIP codes within X mi of …" and the data credits. Always the SVG map (also when the street map is on).
- **Street map:** "Street map" switch (bottom right, `aria-pressed`). First click loads `StreetMap.tsx` with `React.lazy` → MapLibre GL 6.21 + its CSS (own chunks, not in the first load). Style URL `STREET_MAP_STYLE_URL` in `lib/site.ts` (OpenFreeMap "liberty", no key). MapLibre 6 needs its worker as a separate file: `scripts/copy-vendor.mjs` copies it to `public/js/vendor/maplibre-gl-worker-{version}.mjs` (prebuild/predev) and `setWorkerUrl` points to it (same origin). Attribution control always open, bottom left: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap". Same ZIPs, colors, rings and centers as the SVG map; click a ZIP = include/exclude. SVG zoom buttons and note are hidden while it is on; legend stays.

- **Step 3 (2026-12-05): map engine shared with the ZIP code map.** `ZipMap` no longer takes the radius search: `components/radius/RadiusMap.tsx` turns it into a `MapScene` (`lib/map/radius-scene.ts`) and gives the tooltip, legend items and "move center" (`pick`). `MapLegend` / `MapTooltip` are generic; colors are paint tokens (`lib/map/map-paint.ts`, same classes `r0–r2` / `k0–k9`). Pins are drawn above all rings; grey nearby ZIPs also on the street map (lines only). Quick zoom clicks add up on both maps. All radius e2e suites unchanged and green. Details: `handoff/04-zip-code-map.md`.

## Decisions and why
- **Shapes in center mode** load in idle time for the map look only (SR approved 2026-12-05). Counting never waits for them.
- **Distance column moved next to ZIP** (preview had it last): on phones it was hidden behind horizontal scroll.
- **No hard-coded numbers in text** (SR 2026-12-05): ZIP count = sum of `public/data/states.json` (`totalZipCount`), rings/centers/modes from `MAX_RINGS`, `MAX_CENTERS`, `INCLUSION_MODES.length` (also in the home meta description), example miles from `DEFAULT_RINGS`, paste limit from `BULK_LIMIT`, ACS years from `sources.json`.
- Texts changed for data honesty (SR approved): hero ZIP count from data (was "41,000+"), "Data: US Census, HUD & GeoNames", features heading "What you can do with AreaZips" (was "What other free radius tools still miss"), "New" badges removed, CTA "in a few clicks." (was "in under 10 seconds"), FAQ data-source answer matches the real pipeline, paste limit 1,000 (BULK_LIMIT).
- **Comparison table deleted** (SR 2026-12-05): no claims about other tools. The hero checklist and "What you can do with AreaZips" cover what you get. (`PAGES.md` still lists "comparison (verify or remove)" – removed.)
- Default example search on first visit: 77002, rings 5 + 10 mi.
- Tooltip position is set with `element.style.transform` at runtime (allowed by CLAUDE.md §9 exception for dynamic positions).
- **Excel library: write-excel-file 4.1.1** (not SheetJS `xlsx` 0.18.x – known vulnerabilities, npm version no longer updated). Small (writer only, ~25 KB gzip incl. fflate), MIT, maintained (release June 2026), typed cells (String → text, so ZIPs keep leading zeros), browser + Node (tests open the real file). `npm audit`: 0 vulnerabilities.
- **Ad formats checked 2026-12-05 (official pages):** Google Ads bulk locations – one per line, up to 1,000 per paste, ZIP with state name e.g. "94103, California" ([answer/1722043](https://support.google.com/google-ads/answer/1722043)); limit 10,000 locations + 500 radius targets per campaign incl. exclusions ([answer/6372658](https://support.google.com/google-ads/answer/6372658)). Meta: Marketing API ZIP key `US:94304`, up to 50,000 ZIPs per ad set ([basic targeting](https://developers.facebook.com/docs/marketing-api/audiences/reference/basic-targeting), [targeting restrictions](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/targeting-restrictions.md)); the Ads Manager help page ([365561350785642](https://www.facebook.com/business/help/365561350785642)) did not load as text, so the Ads Manager paste format is **not verified** – we copy plain ZIPs one per line. **SR: please test once in Ads Manager.**
- **Embed view not built (left for later, SR asked to decide by size):** the root layout always renders header + footer, so `/embed/` needs a route-group split of `app/` (moves every page), its own noindex rules and an exception to `X-Frame-Options: DENY` / a CSP `frame-ancestors` rule. No Embed button is shown until then (a snippet to a page that does not exist would be broken).
- Exports use the current tab (SR request); a hint above the buttons says so.
- **Hero "ZIP codes near me"** (SR 2026-12-05): big button under the lead + "Your location stays in your browser." Location is asked only on click (never on load; the 77002 example stays). Success → center = location rounded to 3 decimals (`lib/search/geolocation.ts`), one ring `NEAR_ME_DEFAULT_MILES` = 10 mi, smooth scroll to `.results`. Denied / failed / no geolocation → toast "Location is off. Type a ZIP code or city instead." (`LOCATION_OFF`) and focus on the center field; settings unchanged. The near-me section buttons (5–50 mi) use the same flow (radius is set only after location works).
- **Layout tokens** (SR 2026-12-05): `--container: 1440px`, `--gutter: clamp(16px,4vw,32px)`, `--measure: 720px` (`.lead`, `.sec-intro`, FAQ answers). Header, main and footer all use `.wrap`, so every block lines up; cards, grids, FAQ boxes and the tool use the full width.
- **Google Ads batches:** above 1,000 area ZIPs the button reads "Copy batch 1 of N"; each click copies the next 1,000 (`batchCount` / `batchSlice` in `lib/exports/export-text.ts`), then starts at 1 again; a one-line note explains the limit. A new result list resets to batch 1.

## Tests and checks
- `npm run check`: Prettier, ESLint, typecheck, 89 Vitest tests (incl. `tests/unit/review-fixes.test.ts`), build – pass.
- Playwright (scratch scripts e2e / extra / pinch / review, waits on `data-status` of `.results` and the map, no fixed sleeps): 84 checks × 3 runs green, incl. one test per /code-review fix (ocean point, error cleared on retry, no false "0 found" 77002 → 10001, duplicate ring keeps 3 rings, panel colors = map, paste distances follow center, Esc only in map, "Austin TX" / "Austin Texas").
- Playwright (Chrome, scratch script): 77002 + 10 mi → 135 ZIPs (any part 153, entire 120), exclude via table and map, zoom + Esc, all validation messages (4/6 digits, not found, HTML as text, ZIP+4, City/ST), 2 centers, share link restore, paste list, PO tab; pinch zoom + one-finger pan via touch events; no horizontal scroll at 320/360/375/414/768/1024/1366/1920 in light and dark; 0 console errors. Review fixes: share link (Austin) overrides the example, `#c=` gives an empty field, PO Box squares + legend in light/dark, hero/meta/near-me numbers from data/constants.
- Lighthouse mobile (local static server): Performance 93–100, Accessibility 100 (light + dark), Best Practices 100, CLS 0. SEO 63 only because of the intended `noindex`.
- **Part B (2026-12-05):** `npm run check` pass (format, lint, typecheck, **120 Vitest tests** incl. `tests/unit/exports.test.ts` – every format, MA/CT/NJ leading zeros, formula injection, real .xlsx unzipped: ZIP cells `t="s"` – and `tests/unit/map-labels-street.test.ts`), build pass.
- Playwright (scratch `partb.mjs`, waits on `.results[data-status]`, `.exports-box[data-status="done"][data-kind=…]`, `.street-map[data-status="ready"]`, no fixed sleeps): **36/36**. Table fits at 1280/1366/1440/1920 for 77002, 10001, 02108, 90012, 60601, 94103 (STATE visible, no sideways scroll); 375 px no page scroll; labels never overlap (zoom 2× and 6×); PO note + FAQ; Boston 02108 with one ZIP excluded: Excel (text ZIPs, excluded ZIP not in column A, About sheet, library only requested on click), CSV, copy comma, copy lines, Google Ads, Meta Ads, PO tab (ads never contain PO ZIPs, CSV = PO rows), KML, GeoJSON, PNG 1600 px, share link; MapLibre/tiles not requested before the click, street map ready with OpenFreeMap + OSM credit, worker from our domain; 0 console errors. 320–1024 px: map note and "Street map" button do not overlap.
- Follow-ups (scratch `nearme.mjs` 14/14, `edges.mjs` 10/10, `partb.mjs` 36/36): near me allowed (mocked Boston point → "42.359, -71.057", 10 mi, results below the sticky header, location never asked on load) and denied (message, field focus, 77002 kept); NYC 80 mi = 1,355 area ZIPs → batches 1,000 + 355, nothing lost, back to batch 1; edges of header / every main block / footer equal at 360, 768, 1280, 1440, 1920 in light and dark; 0 console errors. Vitest 122.
- Shape detail / labels / header (2026-12-05): Vitest 134 (incl. `tests/unit/detail-shapes.test.ts`: views of Boston, Houston, NYC, LA, Chicago < 300 KB gzip, index sizes match; ring-label obstacle tests). Playwright: partb 36/36, nearme 14/14, edges 10/10, `mobile.mjs` (390 dark header solid while the table scrolls under it – failed on the old build; near-me button visible at 360 light/dark before and after use, contrast 5.5–6.2), street map Boston loads 021 (34 KB) + 022 (2 KB), Houston 770 (70 KB) + 775 (81 KB) raw, plus index.
- Design tweaks (2026-12-05): Vitest 146 (+ `county-name.test.ts`, `svgMapView` tests). Playwright: `table.mjs` 31/31 (10 searches incl. "Rancho Santa Margarita", "Lower Connecticut River Valley", Anchorage at 1280/1440/1920: one line per row, no sideways scroll, ≥13px, 24×24 hit area; 360px comfortable rows), `svgdetail.mjs` 4/4 (no detail on first load at 1440/390, detail after zoom-in), edges 10/10 at 1400px container, partb 36/36, nearme 14/14, mobile 6/6.
- Map parity + panels (2026-12-05): `maps.mjs` runs the SAME 13 checks on the SVG map and the street map (26/26): row hover → dark outline (pixel count), map hover → row + tooltip, click map exclude/include, PO marker is a square (pixel blob fill ≥ 90%), zoom in/out by log2(1.4), button position, no MapLibre controls, click row → zoom to ZIP, fit, ring labels, move-center, full screen fills the screen + refits, no page errors. `panels.mjs` 19/19 (1280 + 1100: hide/show each side, map wider and refit with the outer ring inside, strip "135 ZIPs", same outer edges, remembered after reload, focus; 390: no tabs, saved state ignored; reduced motion; street map dark + theme switch). Earlier suites green again (partb 36, nearme 14, edges 10, table 31, mobile 6, svgdetail 4). Vitest 150 (with `map-resize.test.ts`).
- Lighthouse mobile Part B: first load has no MapLibre, no write-excel-file, no PNG code (own chunks); home JS +12 KB. The PC was busy during the runs (benchmark index 900–2,300 instead of ~2,500): new build 66–87, **old build (commit 8a35e04) at the same time 67–100**, same spread; observed FCP 0.37–1.0 s; Accessibility 100, Best Practices 100, CLS 0 in every run. Re-run on an idle PC after the follow-ups: **97 / 95 / 96, median 96**, A11y 100, BP 100, CLS 0.

## Known issues / TODO
- Long functions left for later (SR 2026-12-05): `useZipSearch`, `toolReducer`, `useMapView`.
- **Embed** (`/embed/` view + snippet with "Map by AreaZips" link): Phase 1.5 after launch (SR decision), see HANDOFF.md.
- **Step 6 CSP** must allow for the street map: `connect-src https://tiles.openfreemap.org`, `img-src blob: data:`, `worker-src 'self' blob:` (MapLibre makes a blob worker that imports `/vendor/…mjs`). PNG export uses `data:` images.
- Meta Ads paste format not verified (see Decisions) – SR tests later.
- PNG labels use the browser's monospace font (an SVG drawn into a canvas cannot use the page's web fonts).
- Results table shows 300 rows at a time ("Show more").
- `MAP_SHAPE_MAX_STATES = 4`: very large radius in center mode draws points.

## How to change common things
- Limits / defaults: `lib/site.ts` (`MAX_CENTERS`, `MAX_RINGS`, `RADIUS_*`, `BULK_LIMIT`, `DEFAULT_CENTER_QUERY`, `MAP_SHAPE_LIMIT`, `TABLE_PAGE_SIZE`).
- Home texts and FAQ: `components/home/content.ts`.
- Map colors: tokens `--c1…--c10`, `--map-*` in `styles/tokens.css`; classes `r0–r2` / `k0–k9` in `styles/tool-layout/` (map paint classes).

## 2026-12-06 UX pass
- The totals bar is now the shared `components/ui/StatsBar.tsx`, used by all 4 tools.
- The paste list has a line-number gutter (`NumberedTextarea`).
- Map PNG: options popover (`PngButton`): Screen view (2× the map, at most 2,400 px wide), Letter portrait 1275×1650, Letter landscape 1650×1275 or A4 portrait 1240×1754 (150 dpi), an optional title and a "Show map key" checkbox. The footer has the logo, "Map by AreaZips", the data credits, the ZCTA note and a QR code with the share link (`uqr` 0.1.3, MIT, no dependencies, loaded only when a PNG is made via `lib/map/png-draw.ts`). Layout code: `lib/map/png-layout.ts`.

## 2026-12-06 Smart height
- Smart height (≥1024 px): the tool fills the screen (`--tool-h`); fluid sizes; compact mode (< 790 px high): center hint, include-option notes and the panel foot in "?" tips, slimmer options, state filter on one line, map key folded. 2+ centers: the center list scrolls inside (one row high). Checked by `tests/e2e/panels.mjs` (6 browser sizes).
- Compact by need (2026-12-06): steps on each panel only while it overflows (`lib/ui/fit-steps.ts`); radius `space` = slimmer options, ring rows, state filter on one line; `text` = 13 px option titles.

## 2026-12-06 Step 4
- Shared stats bar fix: with 5 figures it now uses 2 columns at ≤ 820 px (before, the `[data-n="5"]` 3-column rule won by specificity and labels broke inside words at 360 px). `ColumnsMenu` `useColumns` takes optional `defaults` (bulk tables unchanged: none).

## 2026-12-07 Stats bar on phones + pins (all tools)
- `styles/tool-layout/help-smart.css`: at ≤ 560 px the stats bar figures are 19 px (words 15 px) and may wrap at spaces; labels never break inside a word; nothing is cut.
- Map: pins are drawn last (on top of squares and labels) in `SvgMap.tsx`; `ZipPoints` gets `underPins` (`lib/map/pin-clear.ts`) – squares under a pin / its label get `.po.under` (hidden). Street map: `components/map/streetPins.ts` sets feature state `under` (icon-opacity 0) after every move and data update; `.street-map[data-po-under]` lists them (tests).

## 2026-12-07 Popovers + tool note (shared, all tools)
- `components/ui/usePopoverPlace.ts`: `popoverPlace` (pure, tested) keeps "?" tips, Map PNG options and the Columns menu inside the screen without the scrollbar and inside the tool box; popovers close on page scroll / resize (and outside click / Esc via popover="auto"). `ColumnsMenu` is a popover now (`.cols-menu > button`, `.cols-list:popover-open`).
- The long data notes under the tools (home, ZIP map, distance, county, location pages) are replaced by `ToolNote`. `devcheck`: SVG ↔ street map 5× fast on every tool page; `DEVCHECK_HEADED=1` = headed Chrome with GPU.
- e2e: 24 suites, 1,133 checks green (panels-fit clicks the panel tabs without Playwright's scroll-into-view: it moved the page on a busy PC).

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- Home lead starts with the answer: "AreaZips finds every US ZIP code within a radius … – {totalZipCount} ZIP codes in the 50 states and DC …" (`HomeHero`, number from `states.json`).

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #8: the center list (`.center-list`) scrolls inside only with 2+ centers (`data-multi`, set by `CenterFields`); one center never scrolls, and a list with an error line gets +44 px so the message ("ZIP 00000 was not found.") is readable on wide screens. e2e `gui-audit.mjs` #8 (1440, 1024).
- #3: at the narrow 3-column width (center fieldset < 256 px, i.e. 1024–1180 px) the button reads "Add center (1/10)" (`.add-word` "another" hidden by a container query on `.centers-fs`), so "Use my location" fits next to it and the left panel never scrolls sideways.
- #24: stats bar labels with a "?" keep their last word and the "?" together (`LabelWithTip` in `components/ui/StatsBar.tsx`, `.lbl-end` nowrap); at 1024–1279 px the labels use letter-spacing 0.02em so "POPULATION ?" fits one line even with a classic scrollbar (all tools + location pages). e2e `gui-audit.mjs` #3/#24 (1024 and 1009 px).
- #11: "Paste ZIP list" table columns are ZIP · Miles/Km · City (+ "Center" with the center's color dot and number, title = its field text, only with 2+ centers), so the distance is never off to the right of the narrow panel and no lat/lng label shows. e2e `gui-audit.mjs` #11 (1 and 2 centers, 1280 px).
- #12: `parseZipList` counts skipped repeats (`duplicates`); the paste summary says "400 repeated ZIPs skipped." (unit test in `zip-input.test.ts`).
- A (SR 2026-12-10, all 4 tools): a bare center name ("Portland") no longer gets "Add the state, e.g. “Portland, TX”" (#9 gone) and no longer works only for launch cities: `resolveMapQuery` (`lib/search/map-search.ts`) returns `{ kind: "choices" }` for a name without its state that exists in 2+ states: the 6 states with the most people (name index order, one state file each), shown most ZIP codes first, "Also in N more states – type “Name, ST”." below. Message: "“Springfield” is in 24 states. Pick one below or add the state." Shared UI `components/ui/ChoiceList.tsx` (`NameChoiceList`, styles in `tool-layout/side-panels.css`), the field's `aria-describedby` points to `{field}-choices`. "City, ST" (or "City ST") never shows a list; a name in one state is used directly. A name in one state (city or county) is used as center. Under the field, a pick fills it and looks it up (`CenterField.choices`, reducer `resolved`); with 2+ centers the list is never inside the small scroll box. `stateCodeFor` moved to `lib/search/state-code.ts` (no import cycle with `map-search`). e2e `gui-audit.mjs` A.
- B (SR 2026-12-10): paste list never shows coordinates. One center: the summary says "distance to Center 1 · 77002"; 2+ centers: a line under the city "● Center 1 · 77002" / "Map point 2" (`centerName` in `lib/search/search-view.ts`, unit test `center-name.test.ts`); the city cell may wrap at spaces so ZIP · distance · city fit the 217 px panel at 1024 (headed Chrome, with scrollbar). e2e `gui-audit.mjs` #11/#12/B at 1440 and 1024, 1 and 2 centers.
