# Handoff – Home page radius tool (Step 2, Part A)

| | |
|---|---|
| Route / scope | `/` – `frontend/app/page.tsx`, `components/radius/*`, `components/home/*`, `lib/` tool modules |
| Status | Part A done · Part B (exports, embed, street map) not started |
| Last updated | 2026-12-05, step 2 part A (+ SR review fixes, /simplify cleanup, /code-review fixes) |

## What it does (2–4 lines, plain English)
The home page radius tool with real data: type a ZIP, "City, ST", use your location or click the map (up to 10 centers), set 1–3 rings in miles or km, choose how ZIPs count (center / any part / entire), filter by state, and remove single ZIPs. Totals, a sortable results table (Area / PO Box & unique tabs), an interactive SVG map, a paste-list distance check and a share link. Plus all other home sections from the preview.

## Files
| File | Purpose |
|---|---|
| `app/page.tsx` | composes hero, tool, data note, ads, sections, FAQ (+ FAQPage JSON-LD), CTA, WebApplication JSON-LD |
| `components/radius/RadiusTool.tsx` | client root: reducer state, center lookup, share link, "my location", near-me event |
| `components/radius/useZipSearch.ts` | computes hits (split Area/PO), rings, colors, nearby ZIPs, status + message |
| `components/radius/useSearchData.ts`, `useAsyncValue.ts` | loading steps: `useStatesNear` (sync from states.json), `useZipList`, `useShapes`; each value tied to its key, failed loads retried on the next input |
| `components/radius/ToolPanel.tsx`, `CenterFields.tsx`, `RingControls.tsx`, `SearchOptions.tsx`, `PastePanel.tsx` | left panel |
| `components/radius/ResultTotals.tsx`, `ToolResults.tsx`, `ResultsTable.tsx` | totals, tabs, table, share button |
| `components/radius/ZipMap.tsx`, `MapLayers.tsx`, `MapControls.tsx`, `MapLegend.tsx`, `MapTooltip.tsx`, `useMapView.ts` | SVG map, layers, buttons, key, tooltip, zoom/pan/pinch |
| `components/ui/Tabs.tsx`, `Toast.tsx`, `Segmented.tsx` | reusable tabs (arrow keys), toast (`role="status"`), pill radio group (rings, units) |
| `components/home/HomeHero.tsx`, `HomeSections.tsx`, `NearMe.tsx`, `content.ts` | hero, features, use cases, tool links + city pills, near-me buttons, texts |
| `components/home/Comparison.tsx` | **not rendered** (TODO: competitor claims unverified) |
| `lib/geo.ts` | distance (haversine), units, flat geometry, bounds |
| `lib/inclusion.ts` | `findZipsInRadius` (3 modes, rings, nearest center), `nearestCenter`, `ZipRecord` type |
| `lib/zip-input.ts` | `parseQuery`, `parseZipList`, messages (UX-RULES §1), `closestZipNumber` |
| `lib/url-state.ts` | share link `encodeShareState` / `decodeShareState` (strict) |
| `lib/data.ts` | the only data loader (states, zip3, state ZIPs, shapes) with in-memory cache |
| `lib/topojson.ts` | small TopoJSON → polygons reader (no library) |
| `lib/centers.ts` | text → map point (ZIP, City/ST, lat/lng) |
| `lib/tool-state.ts` | reducer with every user action |
| `lib/map-view.ts`, `lib/totals.ts`, `lib/sort-hits.ts` | projection/viewBox math, totals + formats (count, population, distance), table sort |
| `lib/search-view.ts` | pure helpers on hits: state filter + options, Area/PO split, nearby ZIPs, color classes |
| `lib/build-data.ts` | build-time facts (ACS label, ZIP count, state names) |
| `lib/clipboard.ts`, `lib/geolocation.ts`, `lib/events.ts` | small browser helpers |
| `styles/radius-tool.css`, `zip-map.css`, `results.css`, `home.css` | ported preview styles (brand tokens) |
| `tests/geo, inclusion, zip-input, url-state, topojson, map-totals, tool-state .test.ts` | Vitest |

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
- Share link: `#c=77002|Austin%2C%20TX&r=5,10&u=mi&m=center&s=tx&x=77003&t=po`; `#tool` and other hashes are ignored. A share link **always overrides** the 77002 example (`startQueries` in `lib/tool-state.ts`); a link without valid centers gives one empty field.
- PO Box / unique ZIPs: **small squares** in their own neutral color `--map-pobox` (light `#334155`, dark `#CBD5E1`), square in the legend too – not a ring/center color, clear without color.

## Decisions and why
- **Shapes in center mode** load in idle time for the map look only (SR approved 2026-12-05). Counting never waits for them.
- **Distance column moved next to ZIP** (preview had it last): on phones it was hidden behind horizontal scroll.
- **No hard-coded numbers in text** (SR 2026-12-05): ZIP count = sum of `public/data/states.json` (`totalZipCount`), rings/centers/modes from `MAX_RINGS`, `MAX_CENTERS`, `INCLUSION_MODES.length` (also in the home meta description), example miles from `DEFAULT_RINGS`, paste limit from `BULK_LIMIT`, ACS years from `sources.json`.
- Texts changed for data honesty (SR approved): hero ZIP count from data (was "41,000+"), "Data: US Census, HUD & GeoNames", features heading "What you can do with AreaZips" (was "What other free radius tools still miss"), "New" badges removed, CTA "in a few clicks." (was "in under 10 seconds"), FAQ data-source answer matches the real pipeline, paste limit 1,000 (BULK_LIMIT).
- Comparison table hidden, code kept in `Comparison.tsx` with TODO.
- Default example search on first visit: 77002, rings 5 + 10 mi.
- Tooltip position is set with `element.style.transform` at runtime (allowed by CLAUDE.md §9 exception for dynamic positions).

## Tests and checks
- `npm run check`: Prettier, ESLint, typecheck, 89 Vitest tests (incl. `tests/review-fixes.test.ts`), build – pass.
- Playwright (scratch scripts e2e / extra / pinch / review, waits on `data-status` of `.results` and the map, no fixed sleeps): 84 checks × 3 runs green, incl. one test per /code-review fix (ocean point, error cleared on retry, no false "0 found" 77002 → 10001, duplicate ring keeps 3 rings, panel colors = map, paste distances follow center, Esc only in map, "Austin TX" / "Austin Texas").
- Playwright (Chrome, scratch script): 77002 + 10 mi → 135 ZIPs (any part 153, entire 120), exclude via table and map, zoom + Esc, all validation messages (4/6 digits, not found, HTML as text, ZIP+4, City/ST), 2 centers, share link restore, paste list, PO tab; pinch zoom + one-finger pan via touch events; no horizontal scroll at 320/360/375/414/768/1024/1366/1920 in light and dark; 0 console errors. Review fixes: share link (Austin) overrides the example, `#c=` gives an empty field, PO Box squares + legend in light/dark, hero/meta/near-me numbers from data/constants.
- Lighthouse mobile (local static server): Performance 93–100, Accessibility 100 (light + dark), Best Practices 100, CLS 0. SEO 63 only because of the intended `noindex`.

## Known issues / TODO
- Long functions left for later (SR 2026-12-05): `useZipSearch`, `toolReducer`, `useMapView`.
- **Part B:** Excel, CSV, copy comma/lines, Copy for Ads (check Google Ads + Meta formats first), KML, GeoJSON, PNG, embed snippet, Street map (MapLibre). Hero/feature texts already mention exports.
- Results table shows 300 rows at a time ("Show more").
- `MAP_SHAPE_MAX_STATES = 4`: very large radius in center mode draws points.

## How to change common things
- Limits / defaults: `lib/site.ts` (`MAX_CENTERS`, `MAX_RINGS`, `RADIUS_*`, `BULK_LIMIT`, `DEFAULT_CENTER_QUERY`, `MAP_SHAPE_LIMIT`, `TABLE_PAGE_SIZE`).
- Home texts and FAQ: `components/home/content.ts`.
- Map colors: tokens `--c1…--c10`, `--map-*` in `styles/tokens.css`; classes `r0–r2` / `k0–k9` in `styles/radius-tool.css`.
