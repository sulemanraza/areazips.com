# Handoff – ZIP code distance (Step 3, Part B)

| | |
|---|---|
| Route / scope | `/zip-code-distance/` – `frontend/app/(us)/zip-code-distance/page.tsx`, `components/distance/*`, shared lib modules below |
| Status | **Done** 2026-12-05 (not pushed) |
| Last updated | 2026-12-05, step 3 part B finished |

## What it does (2–4 lines, plain English)
Straight-line distance between two places (ZIP, "City, ST", or a bare city / county name via the name index) in miles or km, with the other unit, compass direction, both ends with city / county, a link to the radius tool and copy. Bulk tab: one pair per line or single ZIPs with a "From" ZIP, up to 1,000 lines, per-line errors, table + Excel / CSV / copy. Mini map with the line on both maps (shared `ZipMap` + `MapScene`).

## Done (in commit cbb409e)
| File | Purpose |
|---|---|
| `app/(us)/zip-code-distance/page.tsx` | breadcrumb, hero, tool, data note ("straight line, not driving"), ads, static example table, uses (3), FAQ (6), CTA, WebApplication JSON-LD (BreadcrumbList via `Breadcrumbs`) |
| `components/distance/useDistanceTool.ts` | state + actions: single (`resolvePlace` both ends, per-field errors), swap, bulk (`parseDistanceLines` → `lookupZips` → `distanceRows`), URL `?from=&to=` and `#bulk` (via `replaceUrl`), example 77002 → 77584 on first load |
| `components/distance/DistancePanel.tsx` | tabs "Two ZIP codes" / "Bulk list" (`Tabs`, class `segs seg-tabs`), From / swap / To fields with own error lines, mi/km, bulk textarea + "From ZIP for single lines" |
| `components/distance/DistanceResult.tsx` | big number + other unit, direction ("10001 is northeast of 77002"; same-place text under 0.05 mi), "not driving" note, both ends, link "All ZIPs within N miles of {from}" (N = ceil(miles), 1…500), copy result |
| `components/distance/BulkDistanceTable.tsx` | rows with line number, errors in place, 300 rows + "Show more", `TableExportBar` |
| `components/distance/DistanceTool.tsx` | `PanelLayout` (inputs · map · result), scene, legend, exports, toast |
| `components/distance/DistanceSections.tsx`, `content.ts` | hero, example table, uses, FAQ texts |
| `lib/search/geo.ts` | + `bearingDegrees`, `compassPoint` (8 points) |
| `lib/search/distance-bulk.ts` | `parseDistanceLines` (any separator, ZIP+4, blank lines skipped, 1,000-line limit, messages from `zip-input`), `zipsOfLines`, `distanceRows` (not-found → line error) |
| `lib/search/place.ts` | `resolvePlace`: ZIP → record; name → group via `resolveMapQuery` (names index), point = `cityPoint` |
| `lib/map/distance-scene.ts` | `distanceScene(pairs, shapes, key)`: ends (paints `k0` From / `k1` To), pins, line with label, fit box; bulk = points + all lines |
| `lib/map/map-scene.ts` | + `lines` layer (`SceneLine`), `boxOfPoints`, `unionBox`; drawn on both maps (`MapLayers` `Lines`, street `lines` / `lineLabels` sources) |
| `lib/exports/distance-export.ts` | header (ZIP from/to, City, State, Miles, Km, Direction), text columns 0–1, About notes |
| `lib/data/build-examples.ts` | `distanceExample(zip, n)`: nearest area ZIPs with people (state from `zip3.json`) for the static table |
| Shared (also used by the ZIP map) | `components/ui/useTableExports.ts` + `TableExportBar.tsx`, `lib/search/tool-links.ts` (radius / map / distance / county links), `lib/exports/export-excel.ts` `textColumns`, `lib/ui/replace-url.ts`, `formatDecimal` in `lib/search/totals.ts` |
| `lib/site.ts` | `DISTANCE_EXAMPLE`, `DISTANCE_BULK_EXAMPLE`, `DISTANCE_EXAMPLE_ROWS` |

## Finished in this session
| File | Purpose |
|---|---|
| `styles/tool-layout/` + `distance.css` / `county.css` | shared by the distance + county pages: tool grid (`.disttool` / `.countytool`, 312 · map · 400 px, **540 px result panel in bulk** via `.is-bulk`, fixed 680 px height ≥ 1201 px, panels scroll), fields, `.pair` + `.swap`, result card (`.big`, `.sub`, `.ends`), bulk table (`.bulk-out`, `.bulk-sum`, `tr.bad`, `.line-err`), static example table (`.dtable`), county parts (share bars, ZIP lists, county cards, CT note) |
| `DistanceSections.tsx` | example table links are plain `<a>` (full load, so the tool reads `?from=&to=` on start; a soft navigation would keep the old tool state) |
| `tests/unit/distance.test.ts` | 17 tests: direction (N/E/S/W, 77002 → 10001 northeast, wrap), `parseDistanceLines` (separators, ZIP+4, blank lines, 4 / 6 digits, text, > 2 ZIPs, single ZIP with / without From, 1,000 / 1,001 lines), `zipsOfLines`, `distanceRows` (not found), export (text columns, problems note, CSV), `distanceScene` (pins, line, fit, bulk), `distanceExample` on real data |
| `tests/e2e/distance.mjs` (+ shared `tests/e2e/helpers.mjs`) | 73 checks: example, swap + URL, city / bare name, per-field errors, km, copy, radius link opens results, `?from=&to=` with leading zeros, `#bulk`, per-line errors, **1,000 lines** (≈ 2 s) + 1,001 → note, CSV / Excel (ZIP columns text, 01001 kept) / copy TSV, both maps (line, pins, tooltip, same camera both ways, zoom / fit / key / full screen never change the result), panels, 360 + 1440 light / dark |
| `tests/e2e/edges.mjs` | `/zip-code-distance/` added (360–1920, light / dark) |

## Decisions and why
- **Tab panels (2026-12-09, PageSpeed):** `role="tabpanel"` (from `tabPanelProps` in `components/ui/Tabs.tsx`) sits on a plain `<div>` that wraps each mode form, never on the `<form>` itself (a form may not have the tabpanel role: Lighthouse "Uses ARIA roles only on compatible elements", Agentic Browsing "Accessibility tree is not well-formed"). The div has no class, so the panel layout is unchanged (same CSS file as live). e2e `webkit` checks no `form[role]`.
- Ends can be a ZIP or a place name (city / county) – same search as the ZIP map, so "Pasadena" works through `names/`; a name's point = average of its area ZIP locations ("Middle of its N ZIP codes").
- Bulk takes **ZIP codes only** (pairs or single + From); a line with more than two ZIPs is an error ("Put one pair per line…"), never guessed.
- Bulk export has only lines with a distance; the About sheet says how many lines had a problem.
- Radius link uses ceil(miles) (min 1, max `RADIUS_MAX`) and the "From" text as center.
- Mini map: detailed shapes of the two ZIP3 prefixes (small files) load in idle time; bulk shows points + lines only (no shapes, light).
- Example table: nearest 12 area ZIPs with people from `DEFAULT_CENTER_QUERY` (77002), built at build time (static HTML).

## SR decisions (2026-12-05)
- Example table: **nearest 12 ZIPs from 77002** (kept).
- Bulk "Copy table": **tab-separated with header** (kept).

## Lighthouse
See the Lighthouse table in `HANDOFF.md` (2026-12-05 Step 3 Part B done note).

## Also fixed this session
- "Runtime AbortError: signal is aborted without reason" (seen by SR in dev): MapLibre 6 `GeoJSONSource.setData()` returns a promise that rejects with an AbortError when a newer update replaces it or the street map closes. `StreetMap.tsx` now catches **only** AbortError (`ignoreAbort`); other errors still surface.

## 2026-12-06 Fixes before Step 4
- Bulk map: numbered marker (= table line) at each "To" ZIP on both maps; numbers that would overlap are hidden (lower line wins), more show when zoomed in. Hover a marker: card with line, ZIPs, city, mi + km; the table row lights up. Hover a row: that line is drawn thick with its marker. ZIP labels when zoomed in. Code: `components/map/LineMarkers.tsx`, `lib/map/line-markers.ts`, `components/map/streetLines.ts`, `components/distance/useLineTooltip.tsx`.
- Export bar = the shared `components/ui/ExportBar.tsx`: single → Copy result, Map PNG, Share link; bulk → Excel, CSV, Copy table, Map PNG, Share link (`useDistanceExports.ts`). A bulk share link carries the list and the "From" ZIP (`#bulk&list=…&from=…`, max 1,500 chars).
- AbortError: MapLibre "error" events are handled (AbortError skipped), see HANDOFF.md.

## 2026-12-06 UX pass
- Stats bar above the map (`DistanceStats.tsx`, shared `components/ui/StatsBar.tsx`): single = Miles | Kilometers | Direction | From → To; bulk = Distances | Shortest | Longest | From.
- Markers read "3 · 77005". Markers that would overlap join one group marker ("1–4", "1, 4", "2, 5, 9", "1–9 (5)") that splits when zoomed in: SVG `groupMarkers` (grid + merge of grown groups), street map MapLibre clustering (`LINE_MARKER_CLUSTER`, same labels from min / max / sum). The From pin shows its ZIP.
- Textarea with a line-number gutter (`components/ui/NumberedTextarea.tsx`); the same numbers are used in the table and on the map.
- Table: Line, To, Mi, Direction; "Columns" menu adds From, City, Km (saved in localStorage `az-cols-distance`). Excel / CSV / Copy always have all columns. The panel no longer widens in bulk mode, so the map keeps its size and fits every line.
- Map PNG: options popover (size, title, map key). Bulk PNG = every line fitted to the picture's shape, every marker labelled (labels stack under each other instead of grouping, up to 8 deep).

## 2026-12-06 Smart height
- Smart height: result card padding + big number fluid; hint + panel foot via `HelpLine` ("?" in compact).

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- Data line under the lead (`components/ui/DataLine.tsx`, CSS `.data-line` in `components.css`): "Data: ZIP locations from Census 2020 ZCTAs and GeoNames · updated {month year} · Data sources" (month from `sources.json` via `dataUpdated()`). `DistanceHero` takes `dataLine`.

## 2026-12-08 Flaky "same camera" check fixed (tests only)
- Cause: after full screen on / off the map first keeps its zoom, and `useRefitOnResize` refits up to 400 ms later (`whenSizeSettles` fallback). In full screen the refit gives +0.35 zoom (box 1000 / 781 px high). `settled()` (2 equal reads 300 ms apart) could return inside that window, so the test read 10.51 before the refit back to 10.16. Both maps behave the same; no app change.
- Fix: `settled()` now watches zoom + size too and needs the camera still for 600 ms (`SETTLED_READS = 2`); shared `checkSameCamera()` in `tests/e2e/helpers.mjs` (distance, county; zipmap has the same code, it runs its own browser). Tolerance ±0.05 (`CAMERA_ZOOM_TOLERANCE`, was 0.3) for "same camera" and "back to SVG keeps the camera". Distance 5 runs in a row 89/89, county 109/109, zipmap 139/139, all zooms equal.
- /simplify: `settled`, `streetOn`, `checkSameCamera(p, check)` and `CAMERA_ZOOM_TOLERANCE` now live in `tests/e2e/map-wait.mjs` (no browser launch, so `zipmap.mjs` imports it too – no second copy); `helpers.mjs` re-exports them.

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #13: when From or To is wrong, the old result is cleared (`setSingle(null)` in `useDistanceTool.calc`): the panel shows "Enter two ZIP codes", no export bar, so Copy result / Share link never use the old pair. e2e `gui-audit.mjs` #13.
- #14 → replaced by A (SR 2026-12-10): a bare name in several states is never picked silently; From / To show a "Did you mean" list (`t.choices`, `t.pick(field, label)` fills the field and measures). `resolveMapQuery` (`lib/search/map-search.ts`) returns `{ kind: "choices" }` for a name without its state that exists in 2+ states: the 6 states with the most people (name index order, one state file each), shown most ZIP codes first, "Also in N more states – type “Name, ST”." below. Message: "“Springfield” is in 24 states. Pick one below or add the state." Shared UI `components/ui/ChoiceList.tsx` (`NameChoiceList`, styles in `tool-layout/side-panels.css`), the field's `aria-describedby` points to `{field}-choices`. "City, ST" (or "City ST") never shows a list; a name in one state is used directly. e2e `gui-audit.mjs` A, `distance.mjs` (Pasadena → pick TX).
- #15: the unit lives in `useDistanceTool` (`unit`, `setUnit`); kilometers are kept in the address bar as `u=km` (default unit = no parameter), so Share link / a copied URL opens in km. e2e `gui-audit.mjs` #15.
- #16: radius button "All ZIPs within 1 mile of …" (singular) and "within 500 miles (max) of …" when the distance is over `RADIUS_MAX`.
- Review cleanup (2026-12-10): the bulk Share link keeps kilometers too (`?u=km#bulk&list=…`, `useDistanceExports`); `setUnitParam` is the one rule for `u=` (single link and unit switch).
