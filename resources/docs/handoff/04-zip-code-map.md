# Handoff – US ZIP code map (Step 3, Part A)

| | |
|---|---|
| Route / scope | `/zip-code-map/` – `frontend/app/(us)/zip-code-map/page.tsx`, `components/zip-map/*`, shared map engine `components/map/*` (now tool-neutral), new `lib/` modules, pipeline steps `build_neighbors.py`, `build_outline.py`, `build_names.py` |
| Status | Part A done (not pushed). Lighthouse ≥ 90 to be re-checked on an idle PC (see Tests) |
| Last updated | 2026-12-05, step 3 part A + SR fixes (tabs, search sync, map key) |

## What it does (2–4 lines, plain English)
An interactive US ZIP code map. It opens light: only the state outlines (8 KB gzip). Search a ZIP, a city or a county, pick a state, or click a state: that state's ZIP shapes load. Color by plain / population / land area / county, show or hide ZIP labels and PO Box points. Click a ZIP for its detail card (type, city, county + HUD split, population, land, density, neighbor ZIPs, links to the radius / distance / county tools, copy). The list "ZIP codes in view" always matches the visible map and exports to Excel / CSV / copy. Works the same on the SVG map and the street map.

## Files
| File | Purpose |
|---|---|
| `app/(us)/zip-code-map/page.tsx` | composes breadcrumb, hero, tool, data note, ads, how-to-read, state maps, FAQ (6), CTA, WebApplication JSON-LD (BreadcrumbList via `Breadcrumbs`) |
| `components/zip-map/ZipCodeMapTool.tsx` | client root: `PanelLayout` (left panel · map · detail + list), click / tap / view handling, exports, toast |
| `components/zip-map/useMapTool.ts` | state on screen, selected ZIP, searched group, search box + error, `#zip=` / `#q=` links (read on load + hashchange, written with `replaceState`) |
| `components/zip-map/useMapToolData.ts` | loads states.json + outline (first view); per state: zips, shapes, neighbors; county splits only when a ZIP is selected |
| `components/zip-map/useMapScene.ts` | builds the `MapScene` (paints, PO points, outlines, home box per action), the grey set (outside a city/county) and the map key |
| `components/zip-map/MapToolPanel.tsx` | search form (UX-RULES §1 errors), state select, "Color the map by", toggles |
| `components/zip-map/ZipDetail.tsx`, `ZipCard.tsx`, `GroupCard.tsx`, `ZipChips.tsx`, `detailLinks.ts` | detail area: one ZIP / a city or county group / empty hint; prefilled links |
| `components/zip-map/InViewList.tsx`, `useMapExports.ts` | sortable "ZIP codes in view" table (300 rows + "Show more") and Excel / CSV / copy |
| `components/zip-map/ZipMapSections.tsx`, `content.ts` | hero, how to read (3), 5 state cards (ZIP counts from data) + city pills, FAQ texts |
| `components/ui/CityPills.tsx` | city pills, shared with home (was inline in `HomeSections`) |
| `components/ui/useAsyncValue.ts` | moved from `components/radius/` (now used by two tools) |
| `lib/map/map-scene.ts` | **`MapScene`**: what both maps draw (ZIPs with a paint token, PO points, grey context, rings, pins, outlines, labels, home box + `homeKey`); `boxOfZips`, `focusBox` |
| `lib/map/map-paint.ts` | paint tokens → color, strength, border (street map); same values as CSS classes |
| `lib/map/radius-scene.ts` | the radius search as a `MapScene` (home page) |
| `lib/map/choropleth.ts` | quantile breaks (5 groups, about the same number of ZIPs), legend rows, county coloring, `paintForZip` |
| `lib/search/map-search.ts` | search box → one ZIP or a city / county group; names without a state via the name index |
| `lib/search/map-url.ts` | `#zip=77002` / `#q=Pasadena` read + write (strict) |
| `lib/search/zip-facts.ts` | density, group totals, ZIPs in a box, state under a point, table sort |
| `lib/exports/map-export.ts` | columns, About notes, file name `areazips-zip-map-{st}.{ext}` |
| `lib/exports/export-text.ts`, `export-excel.ts` | + `cellsToCsv`, `tableSheets`, `sheetsToBlob` (any table; the radius exports use them too) |
| `lib/data/loaders.ts` | + `loadStatesOutline`, `loadNeighbors`, `loadCountySplits` (`decodeCountySplits`), `loadNameIndex` |
| `styles/zip-map.css` | page layout, panel, detail card, list, state cards; paint classes in `styles/tool-layout/map-shapes.css` |
| `tests/unit/zip-map.test.ts` | 46 tests (incl. paint table = CSS for every token) |
| `tests/e2e/zipmap.mjs` | 83 browser checks (see Tests) |

## Data it uses
- First view: `states.json`, **`states-outline.json`** (new, 26.6 KB / **8.1 KB gzip**).
- Per state (on demand): `zips/{st}.json`, `shapes/{st}.json`, **`neighbors/{st}.json`** (new); `county/{st}.json` when a ZIP is selected; `shapes-detail/` when zoomed in (same 300 KB rule as the radius tool).
- Bare names ("Pasadena", "Fort Bend"): **`names/{letter}.json`** (new, one small file per first letter).
- Build time: `sources.json` (ACS label), `states.json` (state ZIP counts, total for the FAQ).

### New data files (pipeline, run only these steps; no rebuild of existing files)
| Step | Output | Size |
|---|---|---|
| `build_neighbors.py` | `public/data/us/neighbors/{st}.json` ×51 – area ZIP → ZIPs that share a border | 1.77 MB raw / 381 KB gzip total; TX 106 / 22.5 KB gzip |
| `build_outline.py` | `public/data/us/states-outline.json` – 51 state outlines, property `st` | 26.6 KB / 8.1 KB gzip |
| `build_names.py` | `public/data/us/names/{a–z}.json` ×26 – place / county name → states, most people first | 446 KB / 132 KB gzip total; largest file 12.8 KB gzip |
- Neighbors: national mapshaper topology of the 1:500k ZCTA file (no simplification); two ZIPs share an arc = they share a border (a corner point alone does not count; water is not a border). 33,642 area ZIPs, 89,763 pairs, 168 without a shared border (islands). 77002 → 77003, 77004, 77006, 77007, 77009, 77010, 77019, 77020.
- Outline source: Census `cb_2020_us_state_20m` (new entry `state_shapes` in `sources.json`), simplified 25%, quantization 1e4.
- `validate.py` checks: neighbor files hold only area ZIPs of that state, pairs both ways, outline has every state, name index complete. `public/data` now 1,125 files (limit 2,000).

## How it works (key logic only)
- **Shared map engine, tool-neutral (this step):** `ZipMap`, `SvgMap`, `StreetMapLayer` / `StreetMap` draw a `MapScene` instead of the radius search. Tools give the scene, a tooltip function, a legend, the note, click handlers (`onTapZip`, `onTapPoint`), `onView` and optional `pick` (radius "move center"). `MapEvents` now: `onHover`, `onTapZip`, `onTapPoint` (no ZIP under the click, or pick mode), `onView` (zoom + box, both maps). `MapHandle.showZip(zip, withZips)` fits a ZIP plus its neighbors. New on both maps: selected ZIP (yellow outline + halo; PO square with yellow edge), state outlines, grey context on the street map (lines only), `homeKey` (fit once per request).
- **Colors:** paint tokens `r0–r2`, `k0–k9` (radius), `qnt0–4`, `cty0–9`, `nodata`, `plain`. SVG: CSS classes (`--hit`, `--mix`, `--edge`); street map: the same numbers from `PAINTS` (fill capped at 0.7 so streets show). A unit test fails if CSS and table differ.
- **Quantiles** come from the area ZIPs of the state on screen (population: ACS; land: 2020 ZCTA). Repeated values merge groups (never an empty group); shades spread so the lightest and darkest are always used. Null → `nodata` grey (`--map-nodata`). 0 people is a real value, not "no data".
- **County colors:** counties touch when a ZIP of one borders a ZIP of the other (neighbors file); greedy, most-connected first, least-used free color of 10, so touching counties always differ.
- **Projection origin** = middle of the state on screen; when it changes, `SvgMap` keeps the camera (layout effect), so switching states never jumps.
- **Search:** `parseQuery` (same field rules as the radius tool). ZIP → `lookupZip`; "City, ST" / "City ST" / "X County, ST" → that state; bare name → state on screen first, else name index (most people first); "County"/"Parish"/… in any letter case = county only. Group card offers the other states ("Also in CA, MD").
- **ZIPs in view** = ZIP points inside the reported visible box, 150 ms after the map stops (`MAP_VIEW_DELAY_MS`); PO Box ZIPs only when shown.
- **Fixed tool height ≥1201 px** (820 px): picking a ZIP (taller card) never resizes the map; the side column scrolls inside.
- **Zoom buttons add up** (both maps, also radius): a click during the 250 ms animation continues from the animation's end, not from the middle (quick clicks were lost before).

### SR fixes (2026-12-05, before Step 3b)
- **Right panel = 2 tabs** (`Tabs`, same style as the radius results): "ZIP details" and "ZIPs in view (N)". Each tab panel takes the full panel height (`.side-panel`, own scroll); the list shows ~20 rows at 1280/1440 instead of 1. The tab lives in `useMapTool` and is set by the actions: select a ZIP / search a group → details; click the selected ZIP again, Esc, or a state change → list; the user can switch any time.
- **Search box sync** (`useMapTool`): select a ZIP (map, list, chip, link) → the box shows that ZIP; group search → the group name ("Fort Bend County, TX"); state change → empty; clear → the group name if one is shown, else empty. Never a ZIP from another state.
- **Map key** (`components/map/MapLegend.tsx`, shared by both maps and the radius tool): smaller (12 px, 16×10 swatches, short titles, no long notes), with a small toggle that folds it to one pill (≤ 230 × 34 px). Choice remembered in localStorage `az-map-key` (`MAP_KEY_STORAGE_KEY`).
- **Tool height** at ≥1201 px is 760 px (was 820): left panel content fits without scrolling at 1280/1440, map and both tabs fill the same height.
- **ZIPs in view now use the exact visible box** (the SVG map reports every view change; the list waits 150 ms after the map stops). Before, the box was rounded to 0.01° and ZIPs at the edge could be missing (test now requires an exact match).

### SR bug fixes (2026-12-05, Arkansas / 71612)
- **Fit button:** Esc and Fit used one handler, so Fit cleared the selection and then fitted to the box of the last search (already on screen) – nothing moved. Now `ZipMap` has `fitView` (button: fit only, selection and tab stay) and `resetView` (Esc: clear + fit). **Fit = what is in focus now:** selected ZIP + its neighbors → else the searched city / county → else the state → else the US (`useMapScene`).
- **Map controls never reach the map:** buttons, key and street switch sit in `.ov-layer` wrappers that stop pointer / click / wheel events (`KEEP_FROM_MAP` in `ZipMap.tsx`), on both maps and on the radius tool.
- **State fit:** used the box of the state's ZIP *points* (`states.json`), so shapes beyond the outer points could be cut and the state was off-center. Now the state's **outline** box (`boxOfPolygons`, Alaska's Aleutians kept west of 180°) is fitted and centered; also after panels open/close and in full screen.
- **"1 Issue" in the Next.js dev overlay:** a clean browser shows 0 issues on all 13 pages (new `devcheck` suite). Your `.next/dev/logs` had (a) `React instrumentation encountered an error … chrome-extension://fmkadmapgofadopljbjfkapdkoienihi` = the **React Developer Tools browser extension**, not site code; (b) a burst of `unhandledRejection: AbortError` right after the street map ran in full screen – MapLibre cancelling its own tile requests (could not be reproduced, no `AbortController` in our code); (c) found by the new check: MapLibre warnings `layers[highway-shield-…].filter[1]: Expected value … number, but found null` from the OpenFreeMap style → fixed with `transformStyle` (`lib/map/street-style-fix.ts`: missing value gets a number with the same result; map looks the same).
- Tests: `zipmap` +36 checks (state fit for AR/TX/CA/FL/NY/AK at 1280/1440, panels closed, full screen: inside, centered ±5%, fills > 70%; every map button on both maps keeps the selected ZIP and the tab), `maps` +2 (radius: map buttons never remove/add ZIPs, both maps), new `tests/e2e/devcheck.mjs` (dev mode, 13 pages: no overlay issue, no console error/warning, no unhandled rejection; uses the running `next dev` on :3000 or starts one), unit `map-fixes.test.ts`.

## Decisions and why
- **Default view = state outline file (8.1 KB gzip)**, not all US ZIP shapes (3.2 MB gzip for all states). Click a state or search to load one state's ZIP chunk (e.g. TX ≈ 214 KB shapes + 60 KB list + 23 KB neighbors gzip).
- **Legend on the map** (top right, like the radius tool), not in the panel: always visible, also in full screen and with the panel closed.
- **Searched city / county:** other ZIPs turn grey (clear focus, legend row "Outside …").
- Click a ZIP = select (no zoom, so the "in view" list stays); search and neighbor chips = select + zoom to the ZIP and its neighbors.
- `#q=Pasadena` without a state on screen picks the state with most people (CA) and offers TX, MD; with Texas on screen, "Pasadena" means Pasadena, TX.
- State select clears the link hash; ZIP / search write `#zip=` / `#q=` (replaceState, no history spam).
- `FAQPage` schema not added (SEO-KEYWORDS: home + location pages only); FAQ text is in the static HTML. Breadcrumb last item now has its URL in JSON-LD.
- Radius tool look unchanged except: pins drawn above all rings; grey context also on the street map (lines only).

## Tests and checks
- `npm run check` green: Prettier, ESLint, typecheck, **210 Vitest** (+46 in `zip-map.test.ts`), build.
- `npm run test:e2e`: **14 suites, 322 checks green** (13 earlier suites unchanged in behavior; `edges` now also checks `/zip-code-map/` light + dark at 360–1920: 20/20; new `zipmap` **83/83**): first view loads only the outline; click a state outline; `#zip=77002` (8 neighbors, yellow outline), neighbor chip, `#q=Pasadena` (CA + "Also in" TX/MD, grey outside), search 10001 / "Austin, TX" / "Fort Bend County" / "harris county texas", errors (2108, 770051, 99999 with closest-ZIP hint, HTML as text), state select loads only that state's shapes, all 4 color modes + legend + "no data" (NY 11717), PO / label toggles, detail links prefilled + radius link opens results, copy, map click select / again / Esc, in-view count = points in the map box (118 = 118), CSV (header, rows), Excel (ZIP text cells, About sheet, library on click), copy list, row hover outline, street map (same camera 11.12 → 11.12, tooltip, click, in-view updates, chips, back keeps camera), panels (wider map, page does not move, strip count, remembered), smart header off the tool, full screen, 360 px + 1440 px light/dark no sideways scroll, 0 console errors.
- Lighthouse mobile `/zip-code-map/`: Accessibility 100, Best Practices 100, CLS 0, LCP 1.4 s in every run; SEO 63 only from the planned `noindex`. **Performance 98** in the one run with a less busy PC (benchmark index 1,193); the other runs (64–87) had benchmark index 240–750 (a game was running, CPU 65%), and home scored 50–73 in the same minutes. Re-check on an idle PC (command below).
- Screenshots: `frontend/tests/e2e/output/zipmap-{light,dark}-{360,1440}.png`, `zipmap-{light,dark}-360-full.png`, `zipmap-street.png`, `zipmap-county-ca.png`, `shot-x-zip-map-{360,1440}.png`.

## Known issues / TODO
- Lighthouse Performance ≥ 90 not confirmed yet (busy PC) – SR to re-run idle.
- A selected PO Box ZIP with the PO switch off has no marker (card still shows).
- Rings / dots: `MapLayers.tsx` (281 lines) and `StreetMap.tsx` (269) are near the 300-line limit.
- Distance and county pages are not built yet: their prefilled links (`?from=`, `?zip=`) work once Step 3 Part B/C reads them.
- Hub search (`/zip-codes/`, Step 4) should link with `#zip=` or `#q=` (both tested).

## How to change common things
- Start color mode / switches: `START_OPTIONS` in `components/zip-map/ZipCodeMapTool.tsx`.
- Radius link miles, list delay: `MAP_RADIUS_LINK_MILES`, `MAP_VIEW_DELAY_MS` in `lib/site.ts`.
- Shades / colors: `QUANTILE_MIX` etc. in `lib/map/map-paint.ts` **and** the matching classes in `styles/tool-layout/map-shapes.css` (unit test checks both).
- Page texts / FAQ: `components/zip-map/content.ts`, `ZipMapSections.tsx`.
- Data: `build_neighbors.py`, `build_outline.py` (`OUTLINE_SIMPLIFY_PERCENT`), `build_names.py` – each runs alone, also part of `run_all.py`.
- Lighthouse re-check (idle PC): `cd frontend && npm run build`, serve `out/` (`node tests/e2e/serve.mjs out 4180`), then `npx lighthouse http://localhost:4180/zip-code-map/ --form-factor=mobile`.

## 2026-12-06 UX pass
- Stats bar above the map (`components/zip-map/ZipStats.tsx`): selected ZIP = ZIP · city | County | Population | Land area. With nothing selected it shows the totals in view: ZIPs | Counties | Population | Land area.
- Map PNG options popover (shared `components/ui/PngButton.tsx`, see 05).

## 2026-12-06 Smart height
- Smart height: detail card follows the screen height; compact: population / neighbor notes in "?" tips, units next to the numbers, split line "Split across N counties ?", smaller chips + links; panel hint + foot via `HelpLine`.
- Compact by need: ZIP card `space` / `dup` (population + land cells, in the stats bar) / `text`. US view refits after a window resize while not zoomed in (`useRefitOnResize`).

## 2026-12-06 Step 4 (location pages)
- Detail card CSS moved (pure move) from `styles/zip-map.css` + `zip-map-fit.css` to `styles/tool-layout/detail-card.css`; `zip-map-fit.css` removed. `ZipCard` and `zipMapTooltip` are reused by the state / city pages (see 07).

## 2026-12-07 /simplify
- `ZipCard.tsx` + `ZipChips.tsx` moved to `components/ui/` and `zipMapTooltip` → `components/map/zipTooltip.tsx` (`zipTooltip`): the state / city pages use them too. `InViewList` uses the shared `SortTh` + `useShowMore`; legend rows via `swatch` / `PO_LEGEND_ITEM` (`MapLegend.tsx`); selected row style `.tool tbody tr.sel` in `tool-layout/tables.css`.

## 2026-12-07 One fit rule (both maps)
- `lib/map/map-view.ts`: `FitRoom`, `homeRoom`, `FOCUS_ROOM`, `projectBox` (moved from SvgMap), `fitBoxView`, `fitCamera`. `SvgMap` fits with `homeRoom(scene.homePadding)`; `StreetMap` gets `homeRoom` + `origin` props and turns every fit into a camera with `fitCamera` (first view, homeKey, Fit, showZip) – no MapLibre `fitBounds` / 24 px padding any more. e2e `map-fill`: US view ≥ 88 % and state / city ≥ 94 % on both maps.

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- Map lead starts "Every US ZIP code on one free map: {area} ZIP code areas (Census 2020 ZCTAs) and {po} PO Box and unique ZIPs." – counts from `zipTypeCounts()` (new in `lib/data/build-data.ts`), `MapHero` takes `area` / `po`.

## 2026-12-08 SR visual review
- "ZIP code maps by state" cards are now `components/ui/StateCards.tsx` (also on the hub); CSS in `pages.css`. Same look.

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #26 (all tools, shared `components/ui/PngButton.tsx`): while the tool's street map is on, the Map PNG popover says "Street map roads are not included in the image." (`.png-street-note`, shown by CSS `[data-tool]:has(.mapbox[data-map="street"])`, so the popover is measured with it). The picture itself stays as decided (ZIP shapes at the street map's camera, SR 2026-12-05).
- A (SR 2026-12-10): a bare name in several states shows "Did you mean" under the search box (`useMapTool` `choices`, `MapToolPanel` → `NameChoiceList`, a pick runs the search) instead of picking the state on screen / with most people. `resolveMapQuery` (`lib/search/map-search.ts`) returns `{ kind: "choices" }` for a name without its state that exists in 2+ states: the 6 states with the most people (name index order, one state file each), shown most ZIP codes first, "Also in N more states – type “Name, ST”." below. Message: "“Springfield” is in 24 states. Pick one below or add the state." Shared UI `components/ui/ChoiceList.tsx` (`NameChoiceList`, styles in `tool-layout/side-panels.css`), the field's `aria-describedby` points to `{field}-choices`. "City, ST" (or "City ST") never shows a list; a name in one state is used directly. The group card's "Also in" chips remain for the rare case of a name found in one state of several. e2e `gui-audit.mjs` A, `zipmap.mjs` (#q=Pasadena → pick TX).
