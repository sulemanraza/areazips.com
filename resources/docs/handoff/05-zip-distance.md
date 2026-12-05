# Handoff – ZIP code distance (Step 3, Part B)

| | |
|---|---|
| Route / scope | `/zip-code-distance/` – `frontend/app/(us)/zip-code-distance/page.tsx`, `components/distance/*`, shared lib modules below |
| Status | **In progress** – tool + page built and compiling, not yet styled / tested / checked (see "What is left") |
| Last updated | 2026-12-05, step 3 part B (paused before /clear) |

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

## What is left (exact list)
1. **CSS** for the page (new file, e.g. `styles/tool-pages.css`, shared with the county page): `.disttool` panel widths / map height, `.pair` (From · swap · To grid), `.swap`, `.field`, `.field-err`, `.wide`, `.resultbox`, `.big` (+ `small`), `.sub`, `.ends` (2 cards, 1 column < 560 px), `.dact`, `.bulk-out`, `.bulk-sum`, `tr.bad`, `.line-err`, `.dtable-wrap`, `.dtable`, `.dist-side`. Port from `resources/previews/03-zip-code-distance.html`.
2. Check the tool looks right at 360 / 768 / 1280 / 1440 px, light + dark (screenshots).
3. **Vitest:** `bearingDegrees` / `compassPoint` (N/E/S/W, 77002 → 10001 = northeast), `parseDistanceLines` (comma / space / tab, ZIP+4, 4 digits → "Did you mean 0…", 6 digits, text, >2 ZIPs, single ZIP with / without From, blank lines, 1,001 lines → truncated), `distanceRows` (not found), `distanceExportRows` / `distanceExportTable` (text columns, problems note), `distanceScene` (pins, line, home), `resolvePlace` mocked if needed.
4. **E2E suite `tests/e2e/distance.mjs`** (add to `run-all.mjs`): single 77002 → 77584 (number, other unit, direction, ends), swap, city "Pearland, TX", bare "Pasadena", errors per field, km switch, `?from=&to=` link and URL update, radius link opens results, copy; bulk example, **1,000-line paste** (+ 1,001 → truncated note), per-line errors, leading-zero ZIPs (02108, 01001) stay text in Excel and CSV, CSV header / rows, copy table, `#bulk` link; both maps (line + pins, same camera when switching, buttons never change the result); panels; 360 px light / dark no sideways scroll; no console errors.
5. **`edges.mjs`:** add `/zip-code-distance/` to `PAGES`.
6. Lighthouse mobile ≥ 90 on an idle PC (3 runs, median).
7. Update this file + `HANDOFF.md` status row; commit (do not push).

## Decisions and why
- Ends can be a ZIP or a place name (city / county) – same search as the ZIP map, so "Pasadena" works through `names/`; a name's point = average of its area ZIP locations ("Middle of its N ZIP codes").
- Bulk takes **ZIP codes only** (pairs or single + From); a line with more than two ZIPs is an error ("Put one pair per line…"), never guessed.
- Bulk export has only lines with a distance; the About sheet says how many lines had a problem.
- Radius link uses ceil(miles) (min 1, max `RADIUS_MAX`) and the "From" text as center.
- Mini map: detailed shapes of the two ZIP3 prefixes (small files) load in idle time; bulk shows points + lines only (no shapes, light).
- Example table: nearest 12 area ZIPs with people from `DEFAULT_CENTER_QUERY` (77002), built at build time (static HTML).

## Open questions for SR
- Example table: keep "nearest 12 ZIPs from 77002", or show distances from 77002 to the 15 launch cities instead?
- Bulk "Copy table" copies tab-separated text with the header (pastes into Excel / Sheets). OK, or a plain list?

## Not confirmed yet (from Step 3 Part A)
- **Lighthouse mobile ≥ 90 for `/` and `/zip-code-map/` is still not confirmed:** the last runs (median 63 / 62) had benchmark index 290–450 because the PC was busy (`Polaris-Win64-Shipping` still using ~7 cores). Re-run on an idle PC together with this page.
