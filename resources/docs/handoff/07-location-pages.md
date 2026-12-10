# Handoff – Location pages (Step 4): hub, 5 states, 15 cities

| | |
|---|---|
| Route / scope | `/zip-codes/` (hub), `/zip-codes/{st}/` (CA, TX, FL, NY, NJ), `/zip-codes/{st}/{city}/` (15 cities) – `frontend/app/(us)/zip-codes/`, `components/location/`, `components/hub/`, `components/us/StateNote.tsx`, `lib/us/location-*.ts`, `lib/data/build-locations.ts` |
| Status | done (not pushed) |
| Last updated | 2026-12-06, step 4 |

## What it does (2–4 lines, plain English)
Every state and city page shows, in the static HTML: H1, an answer box with the key numbers, 6 fact cards, the first 100 ZIP rows, ZIPs by county (NYC: borough), cities (state) or nearby cities (city), an FAQ written from that page's own numbers, data date + sources, and a CTA to the radius tool at the city center. The tool (same PanelLayout / map engine as the other tools) has filters (search, ZIP type, county / borough), a stats bar, the map (page ZIPs colored by county, grey context around a city, center pin, PO Box squares) and a sortable list with Columns menu and exports. The hub has a search box (→ ZIP code map), a US tile map, the A–Z list, city pills and 4 FAQs.

## Files
| File | Purpose |
|---|---|
| `app/(us)/zip-codes/page.tsx` | hub: hero + `HubSearch`, `StateTiles`, `StateList`, ad, city pills, FAQ (4), CTA |
| `app/(us)/zip-codes/[st]/page.tsx`, `[st]/[city]/page.tsx` | load the page content at build time (`loadStatePage` / `loadCityPage`), metadata (title with ZIP count, noindex flag), compose `LocationPageView` |
| `components/location/LocationPageView.tsx` | page order: breadcrumb, H1, answer box, facts, tool, data note, state note, ad, by county, cities / nearby, ad, FAQ (+ FAQPage), updated line, CTA |
| `components/location/LocationFacts.tsx` | answer box + 6 fact cards |
| `components/location/CountyCards.tsx` | by-county cards (chips `#zip=…`, "show all" `#c=…`); state: 12 cards × 24 chips + one line per other county |
| `components/location/LocationSections.tsx` | `PlacesSection` (state: city pages + 48 place cards + "Show all N places" folded), `NearbySection` (city: 8 nearest places), `UpdatedLine` |
| `components/location/LocationTool.tsx` | client root: `PanelLayout` (filters · stats · map · list / details) |
| `components/location/useLocationTool.ts` | filters, sort, picked ZIP, tab; hash `#q=&t=&c=&zip=` read on load + hashchange (scrolls to the tool), written with `replaceUrl` |
| `components/location/useLocationData.ts` | state ZIP file at once; county splits idle; neighbors + shapes only when the map is in view (state: `shapes/{st}.json`; city: ZIP3 detail files ≤ `DETAIL_MAX_KB`) |
| `components/location/useLocationView.ts` | filtered + sorted rows, totals, scene, grey set, map key |
| `components/location/LocationPanel.tsx`, `LocationStats.tsx`, `LocationSide.tsx`, `LocationTable.tsx`, `LocationRow.tsx`, `useLocationExports.ts`, `types.ts` | left panel, stats bar, right tabs (list / `ZipCard` details), table, exports |
| `components/hub/HubSearch.tsx`, `HubSections.tsx` | hub search (`hubSearchTarget`), tile map, A–Z list |
| `components/us/StateNote.tsx` | Connecticut note (from the county file's `note`); shown on any location page of a state that has one – ready for CT, no launch state has one |
| `lib/us/location-facts.ts` | page file types, `needsNoindex`, `downtownZip`, `countyGroups`, `nearbyPlaces`, `splitFacts`, sums |
| `lib/us/location-faq.ts` | `stateFaq`, `cityFaq` from a `LocationSummary` |
| `lib/us/location-page.ts` | `statePage`, `cityPage`: everything a page shows (pure), `placeHref` |
| `lib/us/hub-faq.ts`, `lib/us/state-tiles.ts` | hub FAQ from `states.json`; 12 × 8 tile grid |
| `lib/search/location-list.ts`, `location-url.ts` | rows (miles, HUD split), filter, sort, totals, `describeFilter`; hash state |
| `lib/exports/location-export.ts` | columns (all, ZIP text), About notes, file names `areazips-{st}[-{slug}]-zip-codes` |
| `lib/map/location-scene.ts` | `locationScene`, `contextZips` |
| `lib/data/build-locations.ts` | reads `data/us/pages/*.json` + `public/data/us/{zips,county}/{st}.json` at build time |
| `styles/location.css` | tool widths (left 264, right 440), list cells |
| `styles/pages.css`, `styles/pages-hub.css` | answer box, facts, places, updated line; hub tiles + A–Z; moved here: `.ziplist`, `.bycounty` (from county.css) |
| `styles/tool-layout/detail-card.css` | ZIP detail card, moved from `zip-map.css` + `zip-map-fit.css` (pure move; now used by 2 tools) |
| `tests/unit/location-pages.test.ts`, `location-tool.test.ts` | 23 tests |
| `tests/e2e/hub.mjs`, `tests/e2e/location.mjs` | new suites; `edges`, `devcheck`, `panels-fit` include the new pages |

## Data it uses
- Build time: `data/us/pages/{st}.json`, `{st}-{slug}.json` (pipeline `build_pages.py`), `public/data/us/zips/{st}.json`, `county/{st}.json`, `states.json`, `sources.json` (`generated_at` → "Data updated December 2026").
- **New field (pipeline):** `biggest_city` in state page files = largest GeoNames cities15000 place of the state (TX Houston, CA Los Angeles, FL Jacksonville, NY New York City, NJ Newark). Only `build_pages.py` + `write_sources.py` re-run (no `run_all.py`); other values unchanged. `sources.json → rules` got `state_biggest_city` and `downtown_zip`.
- Browser: `zips/{st}.json` on load, `county/{st}.json` idle, `neighbors/{st}.json` + shapes when the map is on screen, `states-outline.json`.

## How it works (key logic only)
- Membership = the page file's `zip_list` (NYC = 5 borough counties, from the pipeline).
- **Downtown ZIP** (`downtownZip`): nearest area ZIP to the center with population > 0 **and** land > 0.0 sq mi. Results: Houston 77002, NYC 10007, Chicago 60602, Atlanta 30303 (30334 skipped), Seattle 98101 (98164 skipped: 292 people in one tower, 0.0 sq mi), Dallas / San Diego skip 75270 / 92132. The FAQ says when a closer ZIP was skipped.
- Miles column: city = city center (Chicago State & Madison); state = biggest city's point.
- Stats bar follows the filters (state: ZIPs | Area / PO | Counties | Population | Land; city: … | Downtown ZIP). Until the list file loads, the build-time totals (same numbers).
- Map: page ZIPs colored by county (touching counties differ, via neighbors); filters grey out the rest; city pages draw other ZIPs of the state around the city in grey; pin at the center. Key: ≤ 6 counties by name, else "N counties – touching counties differ". Home view = box of the ZIP points (never jumps when shapes arrive).
- List: first 100 rows (ZIP order) in the HTML; full list after the state file loads; "Show more" in steps of 300. Columns: ZIP, County (+ HUD share for split ZIPs), People always; City / Type / Sq mi / Mi in the Columns menu (state default City + Mi, city default Sq mi + Mi; `az-cols-state` / `az-cols-city`).
- Nearby cities: places of the same state, distance to the middle of their ZIP points, 8 nearest; link to a city page if one exists, else `/zip-code-map/#q=Name, ST`.

## Decisions and why
- **State page size:** TX had 254 county cards + 1,469 place links = 1 MB HTML (126 KB gzip). Now 12 county cards × 24 chips + one line per other county, 48 place cards; the other places load when "All N places" is opened (not in the HTML) → TX 268 KB / 40 KB gzip, Houston 124 KB / 20 KB gzip. Both orders use `placeCounts` (most ZIPs, then name). `content-visibility: auto` was tried and dropped: Lighthouse A11y fell to 94 (contrast not measurable).
- **Downtown ZIP also needs land > 0.0 sq mi** – SR's list of ZIPs to avoid included 98164 (it has 292 residents, so "population > 0" alone keeps it). **SR to confirm.**
- Hub has BreadcrumbList only (PAGES.md); state and city pages BreadcrumbList + FAQPage.
- Connecticut note component is generic (`StateNote`, data-driven); appears automatically when CT gets a page.
- Bug fixed on the way (shared): stats bar with 5 figures stayed 3 columns on phones (≤ 820 px) because `[data-n="5"]` was more specific → now 2 columns (labels no longer break inside words). Affects the radius tool too.

## Tests and checks
- `npm run check`: Prettier, ESLint, typecheck, 303 Vitest, build, html-validate 0 errors.
- e2e: `hub` 20 checks, `location` 91 checks (TX, NJ, NYC, Chicago, Houston: static HTML, filters, map grey-out, sort, Columns, county card links, map click, "All places", Excel / CSV / copy / PNG / share, panels, CTA, 360 / 1440 light + dark, console). `edges` (hub, TX, Houston, NYC at 360–1920 light / dark), `devcheck` (+ Houston #zip, NYC, NJ), `panels-fit` (TX, Houston, Houston details, NYC borough at 6 sizes; Houston panels closed + full screen).
- Lighthouse mobile (production build, 2 runs each). With gzip (like Cloudflare; scratch gzip server): `/zip-codes/tx/` 98 / 99, `/zip-codes/tx/houston/` 100 / 100; A11y 100, BP 100, CLS 0, FCP ≈ 1.1 s. With the repo's `serve.mjs` (no compression): TX 87–91 (the 268 KB document is sent uncompressed), Houston 98. SEO 63 only from the planned site-wide noindex.

## Known issues / TODO
- Pages with < 5 ZIPs or missing facts get `noindex` (`needsNoindex`): none of the 20 launch pages does.
- Nearby cities are same-state only (NYC does not list Jersey City).
- State maps draw 610 (TX) PO Box squares at the state view – same as the ZIP code map.

## How to change common things
- Add a state / city: add it to `data/us/launch.json`, run `build_pages.py`, build. No code.
- Card / place limits: `CARD_LIMITS` (`CountyCards.tsx`), `TOP_PLACES`, `NEARBY_PLACES`, `STATIC_ROWS` (`lib/us/location-page.ts`).
- FAQ wording: `lib/us/location-faq.ts`, `lib/us/hub-faq.ts`.

## 2026-12-07 Review fixes (SR)
- **Stats bar = the current list** (follows search, type, county): first figure "In this list" – "2,600 ZIPs", filtered "610 of 2,600"; the fact cards above keep the whole page's numbers (static, SEO). `LocationStats.tsx`.
- **County share never cut:** the county cell is name + share; only the name ends with "…", the share ("69.4%") is always whole (`.cty` / `.cty-name` / `.share` in `location.css`). e2e checks every share cell on TX.
- **Map fills the box:** home = box of the page's ZIP **shapes** (refits once when they load; projection origin stays the points' middle), `homePadding` = `PAGE_VIEW_PADDING` 3 % per side (`lib/map/location-scene.ts`). TX and Houston fill 94 % at all 6 smart-height sizes, panels open and closed (`panels-fit`).
- **Long lists folded:** "Show all 254 counties" and "Show all 1,469 places" are `<details>`; the text stays in the static HTML (SEO). The on-demand `AllPlaces.tsx` is removed (list back in the HTML, plain text).
- Tests: `location` 96, `hub` 20, `panels-fit` 176 green; npm run check (303 Vitest, html-validate). Note: `location.mjs` (339) and `panels-fit.mjs` (358) are over the 300-line rule like the older e2e files – split them in the planned e2e clean-up.

## 2026-12-07 Phones + pins (SR)
- Downtown ZIP rule (population > 0 and land > 0.0 sq mi) confirmed by SR.
- City / state pins stay readable: PO squares under the pin or its label are hidden on both maps (TX state view hides 109 around Houston; they show again when zoomed in). e2e `phones`.

## 2026-12-07 /simplify (no behavior change, except a fix)
- Shared instead of copied: `plural` / `andList` / `slugify` (`lib/search/totals.ts`), `groupTotals` for list totals (`rowTotals`, page sums), `loadDetailShapesFor` (`lib/data/loaders.ts`, also county), `cityPoint` for nearby places, `zipsInBox` + `minSpanBox` for city context, `sharePercent`, `boxesOverlap` / `Box`, `encodeMapHash` for place links, `SortTh` + `useShowMore` (all result tables), legend `swatch` / `PO_LEGEND_ITEM`.
- Constants in `lib/site.ts`: `CITY_CONTEXT_MARGIN`, `PAGE_VIEW_PADDING`, `STATE_COUNTY_CARDS`, `STATE_CARD_ZIPS`, `MIN_SPAN_DEG` (also county scene), `LEGEND_MAX` (also county tool), `HASH_WRITE_DELAY_MS`.
- Faster: list search uses a normalized key cached per row; ZIP sort uses plain string compare and one `Intl.Collator`; HUD splits arriving later change only the split rows (`withSplits`); a state's shapes / neighbors no longer wait for its ZIP list; SVG pins project PO points once per scene (zoom frames only divide); street map pin check skips views without pins and hover-only updates; the hash follows the search box after typing pauses (300 ms).
- `Rings` and `Pins` are separate SVG layers (pins last). `stateName` (unused) removed; `LocationToolData` is a `Pick` of `LocationPage`.
- Fix found on the way: sorting the list by ZIP descending did not work (the ZIP column always sorted ascending).
- Skipped: `URLSearchParams` for the page hash (it turns a broken "%" into "�" instead of ignoring it); street map `homePadding` (both-maps parity, for /code-review); `homeKey` refit mechanism and `data-po-under` test hook (deeper changes outside this diff); phone stats CSS stays in `help-smart.css` (`forms.css` would pass 300 lines).

## 2026-12-07 /code-review fixes (approved by SR)
- Missing facts: `LocationSummary.largest` / `mostPeople` / `range` may be null; `AnswerBox`, `FactCards` and the FAQ leave those parts out (page builds with noindex). Unit test.
- Hash: `useLocationTool` cancels the delayed search-box hash write when a link changes the hash, and on unmount.
- "Show more": `LocationTable` restarts on `listKey` (filters + sort, from `useLocationView`), not on a new rows array – the idle HUD splits no longer reset it.
- Street map pins: `forgetPoUnderPins` (called on `style.load`) – after a theme switch the squares under the pin are hidden again.
- Stats bar: `totals` null while a filter is on and the full list is not loaded → "Loading…" in each figure (`data-loading`, `aria-busy`); the downtown ZIP stays.
- `slugify` (lib/search/totals.ts): cut to the length first, then trim dashes.
- Files split (pure move): `lib/map/map-fit.ts` (fit rule), `components/map/MapMarkers.tsx` (Rings, Pins, Lines), `components/map/streetImages.ts` (PO squares, pins).
- e2e `location-fixes` (Show more with held splits, link after typing, Loading… with a held ZIP file, theme switch on the street map).

### 2026-12-08 SEO audit fixes – step 2 (titles, descriptions, keywords; SR approved)
- **Titles:** state / city "{Name} ZIP Code Map & List – All {N} ZIP Codes | AreaZips"; over 60 characters → "– {N} ZIP Codes" → "– {N} ZIPs" (`fitTitle`, `locationTitle` in `lib/seo.ts`). NYC uses `short: "NYC"` from `launch.json` (new optional field, also `City.short`).
- **Descriptions:** 140–160 characters with one fact (`fitDescription` picks the first option inside `DESCRIPTION_MIN/MAX` from `lib/site.ts`): state "{State} has N ZIP codes in C counties. …", city "… Downtown ZIP: {zip}. …" (no downtown ZIP → "in C counties"). `stateMeta` / `cityMeta` now take the page's `LocationSummary`. Unit test `seo.test.ts` checks every real launch page: titles ≤ 60, descriptions 140–160, unique.
- **NYC answer box:** "New York City (NYC), NY has …" (`LocationSummary.short`).
- **NY state page:** link line in the answer box "Looking for New York City? 311 ZIPs in the 5 boroughs →" (`p.answer-more`). Rule: the launch city whose name starts with the state name (`namesakeCity`, `featuredCityText` in `lib/us/location-page.ts`; numbers from the city page at build time in `app/(us)/zip-codes/[st]/page.tsx`). Other states have none.

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- **Hub:** lead "Full ZIP code maps and lists for 5 states – 9,543 ZIP codes in California, Texas, Florida, New York and New Jersey. …" (`zipTypeCounts(LAUNCH_STATE_CODES)`). The state list now comes right after the hero, before the tile map: H2 "ZIP code lists by state", "Ready now: 5 states with 9,543 ZIP codes in all.", live states as links with ZIP counts, then "Coming soon:" the other 46 as plain text (each still `data-state`; CSS `.soon-list` in `pages-hub.css`). e2e `hub`: live states + total before the tiles.

### 2026-12-08 SEO audit fixes – step 4 (links + unique city text)
- **"What stands out in {City} ZIP codes"** (city pages, after the county cards; `NotesSection` in `components/location/LocationLinks.tsx`, `.notes-list` in `pages.css`). Sentences from `lib/us/city-notes.ts`, each only when notable (constants at the top of the file):
  - PO Box / unique share vs the state, when ≥ 10 points apart (`PO_SHARE_GAP`) – 13 of 15 cities today;
  - 3-digit ZIP prefixes, when the city uses ≤ 4 (`MAX_PREFIXES`) – all but NYC;
  - split-county ZIPs (HUD, 2+ counties) named, up to 3 + "and N more" – 10 cities;
  - fewest vs most people among area ZIPs with people and land, when ≥ 5 such ZIPs;
  - ZIPs shared with another launch city page (`sharedZipsNote`, computed in the city route) – **none today** (city membership = GeoNames place name, so pages never overlap); the rule stays for future cities.
  Unit tests: `tests/unit/city-notes.test.ts` (13). No new data, only counts / shares / names from the data files.
- **"More city ZIP code pages"** (city pages, after "Cities near"; `MoreCitiesSection`): 6 other launch city pages, same state first, then nearest (`moreCityPages`, `MORE_CITY_PAGES` in new `lib/us/city-links.ts`; `namesakeCity` / `featuredCityText` moved there from `location-page.ts`). City pages now get 8–14 internal links from other city pages.
- **County cards → county tool:** "{County} in the county lookup →" (`countyLink(first ZIP)`, `.card-link`).
- **State pages:** "Other states: California ZIP codes · …" line after the cities section (`OtherStatesLine`, `.other-states`).
- `LocationPage.notes` (city: from `cityNotes`, state: `[]`).

## 2026-12-08 /simplify (no output change: built HTML text identical)
- City route uses `launchLocationPages()` (lib/site-pages.ts) instead of its own loop; `moreCityPages` alone leaves the page itself out.
- New helpers: `listWithMore(items, max)` in `lib/search/totals.ts` ("A, B, C and N more": county list in the answer box, split-ZIP note) and `groupsLabel(n, boroughs)` in `lib/us/location-faq.ts` (seo, llms.txt, featured-city line). Tests: `tests/unit/text-lists.test.ts`.
- Hub: `StateList` gets the live ZIP total from the page (one number for lead + list); `zipTypeCounts` has no `states` field; `totalZipCount()` = `zipTypeCounts().zips`.
- Hero check lists: one `components/ui/HeroChecks.tsx` (home, map, distance, county).

## 2026-12-08 /code-review --fix
- Hub: "Coming soon:" line only when some states are not live yet. `LocationSummary` JSDoc back above the type.
- Home lead (data honesty, CLAUDE.md §6): "on Census 2020 shapes (PO Box ZIPs as points)" – the total includes PO Box / unique ZIPs, which have no shape.
- Skipped (noted): page routes still build `featuredOf` / city links (move to lib later); "More city pages" also links noindex cities (none today); data-sources lead has no fallback if the `hud` id is renamed in sources.json.

## 2026-12-08 SR visual review
- "What stands out" (`.notes-list`): disc bullets in `--brand`, bullets at the heading's left edge (`--bullet-room` 1.15em), text width = `--measure` like `.sec-intro`.
- "ZIP codes by county" (`.bycounty`, also county tool): left-aligned CSS grid 3 / 2 / 1 columns – 1–2 cards no longer centered.
- "More city ZIP code pages" (`.places.city-cards`): city name on line 1 (nowrap, ellipsis as a guard), "ZIP codes" + "665 mi · 39 ZIPs" on line 2; min card width 260 px. Checked at 1440, 1280, 390.
- Hub: live states shown with the ZIP code map's state cards (`components/ui/StateCards.tsx`, CSS moved from `zip-map.css` to `pages.css`; `.statelist` removed); every card has `data-state`. `CityPills` title is optional – the hub has no h3 under its h2.
- Unknown city / state URLs (`/zip-codes/ny/houston/`, `/zip-codes/tx/nowhere/`, `/zip-codes/zz/`): 404 page (e2e `textpages`); every city URL in `out/` checked against the built pages (15/15).

## 2026-12-08 NYC wording (SR fixes 7–9)
- Stats bar: "Boroughs" instead of "Counties" on New York City (`LocationStats` prop `boroughs`).
- "What stands out": split ZIPs "cross a borough line", named by borough ("10038 (Manhattan / Brooklyn)"; counties outside NYC keep their name, e.g. "Queens / Nassau County") – `CityNoteInput.boroughs`.
- Comparisons name "New York State" when the city's name starts with the state's (`stateLabel` in `lib/us/city-notes.ts`). Unit tests in `city-notes.test.ts`, e2e in `location.mjs`.

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #5 (hub `/zip-codes/` tile map): no text under 12 px. Tile codes 14 px (12 px ≤ 560 px); the state name under a live tile is 12 px and shows only when the tile row is ≥ 860 px wide (`@container` on `.tiles`, tiles ≥ 66 px), else the 2-letter code alone. Each live tile link is named "NY New York ZIP codes" (`aria-label`, contains the visible text). e2e `gui-audit.mjs` #5 (1440, 768, 390, 360).
