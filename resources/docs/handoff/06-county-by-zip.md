# Handoff – County by ZIP code (Step 3, Part B)

| | |
|---|---|
| Route / scope | `/county-by-zip-code/` – `frontend/app/(us)/county-by-zip-code/page.tsx`, `components/county/*`, `components/us/CountyShareBars.tsx` (US-only HUD split UI) |
| Status | **Done** 2026-12-05 (not pushed) |
| Last updated | 2026-12-05, step 3 part B finished |

## What it does (plain English)
Type a ZIP: its county, county FIPS and state; HUD address shares and Census land shares as **separate**, labelled bars (with source + date); Connecticut note when relevant; other ZIPs in that county; links to the map, radius and distance tools. Bulk tab: up to 1,000 ZIPs → ZIP, city, county, FIPS, share %, other counties; Excel (ZIP and FIPS as text) / CSV / copy. URL `?zip=` and `#bulk`. Map (both maps) of the county's ZIPs with the ZIP outlined.

## Done (in commit cbb409e)
| File | Purpose |
|---|---|
| `components/county/useCountyTool.ts` | state + actions: single lookup (only 5-digit ZIPs; ZIP+4 cut; UX-RULES messages; not found → closest ZIP hint) → `{record, splits (county/{st}.json), stateZips}`; bulk (`parseZipList` → `lookupZips` → county files of the states involved); URL `?zip=` / `#bulk` via `replaceUrl`; example `COUNTY_EXAMPLE_ZIP` (77083, split Harris / Fort Bend) on first load |
| `lib/us/county-shares.ts` | `countyAnswer(record, split)` (main county = largest HUD share, else the ZIP's own county; share or null; other counties), `othersText`, `formatShare` ("61.7%"), `zipsInCounty` |
| `lib/data/loaders.ts` | `loadCountySplits` / `decodeCountySplits` (HUD version, CT note, HUD + land shares with names) – already used by the ZIP map |
| `lib/data/build-examples.ts` | `countyCard(fips, state, stateName, max)`: ZIPs with addresses in a county; `partial` (= *) when its HUD share there is below 100% (also for ZIPs whose main county it is) |
| `lib/site.ts` | `COUNTY_EXAMPLE_ZIP`, `COUNTY_BULK_EXAMPLE` (77002, 77083, 02108, 06103 CT, 90210, 99999), `COUNTY_OTHER_ZIPS_MAX` (40), `COUNTY_CARD_MAX_ZIPS` (60) |
| Shared, ready to use | `PanelLayout`, `ZipMap` + `MapScene`, `MapLegend`, `Tabs` (`segs seg-tabs`), `useTableExports` + `TableExportBar` (Excel `textColumns`), `tool-links.ts` (`mapLink`, `radiusLink`, `distanceLink`, `countyLink`), `replaceUrl` |

## Finished in this session
| File | Purpose |
|---|---|
| `components/us/CountyShareBars.tsx` | **US only.** Two separate lists: "Share of addresses by county" (HUD-USPS ZIP–County crosswalk + quarter) and "Share of land by county" (Census 2020 ZCTA–county relationship file); bars are SVG `<rect width>` (no inline styles, `forced-colors` safe); not in HUD → note; PO Box → "no land area, so there is no land share"; state note (Connecticut planning regions vs former counties) |
| `components/county/CountyPanel.tsx` | tabs "One ZIP code" / "Bulk list"; ZIP field `inputmode="numeric"` + "Find county", error line; bulk textarea with "N of 1,000 ZIP codes" counter |
| `components/county/CountyResult.tsx` | "ZIP code X is in" + main county big; "Mostly – 61.7% of addresses. The rest is in …" / "The whole ZIP code is in one county."; County FIPS + state (state FIPS) and ZIP cards; share bars; "Other ZIP codes in {county}" (40 links `?zip=`, looked up in place, + "and N more (main county only)"); links map / radius / distance; copy result |
| `components/county/BulkCountyTable.tsx` | ZIP, City, County, FIPS, Share, Other counties (HUD only – SR); not-found rows in place; "Not ZIP codes (skipped)" line; 300 rows + "Show more"; `TableExportBar` |
| `components/county/CountyTool.tsx` | `PanelLayout` (inputs · map · result); `ZipMap` on both maps; map click on a ZIP = look it up; map key = counties (max 6) + "Yellow outline: ZIP …" |
| `components/county/content.ts`, `CountySections.tsx` | hero + 4 checks, county cards, "Why some ZIP codes have more than one county" (3 cards, real 77083 numbers), 6 FAQ (HUD quarter + CT note in the answer) |
| `app/(us)/county-by-zip-code/page.tsx` | breadcrumb, hero, tool, data note (address vs land share, HUD quarter), ads, county cards, why-split, FAQ, CTA, WebApplication JSON-LD (+ BreadcrumbList via `Breadcrumbs`) |
| `lib/exports/county-export.ts` | header ZIP code, City, State, County, County FIPS, Address share %, Other counties; **text columns 0 + 4**; About notes: HUD version(s), land source, state notes (CT), how many not found / not ZIPs |
| `lib/map/county-scene.ts` | `countySingleScene` (ZIPs whose main county is one of the ZIP's counties, colored by county with `categoryPaint`, fit = main county, refit once when the shapes arrive); `shapePrefixes` = only the ZIP3 detail chunks the shown counties need (looked-up ZIP first, budget `DETAIL_MAX_KB`) – loaded in idle time **once the map is on screen** (`useInView`), never the whole state file, `countyBulkScene` (points colored by county), `atLeastSpan` (one ZIP never zooms to nothing) |
| `lib/site.ts` | `COUNTY_CARDS` (SR: Harris TX 48201, Los Angeles CA 06037, Miami-Dade FL 12086, Kings NY 36047, Bergen NJ 34003) |
| `lib/data/build-examples.ts` | + `hudVersionOf(state)` for page text |
| `tests/unit/county.test.ts` | 14 tests: `countyAnswer` (split 77083, one county, no HUD row), `formatShare`, `othersText`, `zipsInCounty`, export (rows, text columns 0 + 4, leading-zero FIPS 06037 in CSV, notes, CT note), `countyCard` on real data (partial *, limit, 06037, unknown → null), `hudVersionOf`, scenes, `atLeastSpan` |
| `tests/e2e/county.mjs` | 82 checks: 77083 (two HUD bars, two land bars, labels + sources), 77002 (one county), 02108, **CT 06103** (Capitol Planning Region, land = Hartford County, note), PO Box 77001 (no land share), errors (4 / 6 digits, text, not found), `?zip=` + URL, other-ZIP link, tool links (map link opens the ZIP card), copy, map click looks up a ZIP, 3-county ZIP 77546; bulk example (99999 not found, CT FIPS 09110), invalid pieces, **1,000 ZIPs**, 1,001 → note, CSV / Excel (ZIP + FIPS text, 06037 kept) / copy TSV, `#bulk`; both maps (same camera, tooltip, buttons never change the result); panels; 360 + 1440 light / dark |
| `tests/e2e/edges.mjs` | `/county-by-zip-code/` added; `devcheck` already listed it |

## Decisions and why
- **Tab panels (2026-12-09, PageSpeed):** `role="tabpanel"` (from `tabPanelProps` in `components/ui/Tabs.tsx`) sits on a plain `<div>` that wraps each mode form, never on the `<form>` itself (a form may not have the tabpanel role: Lighthouse "Uses ARIA roles only on compatible elements", Agentic Browsing "Accessibility tree is not well-formed"). The div has no class, so the panel layout is unchanged (same CSS file as live). e2e `webkit` checks no `form[role]`.
- **Main county = largest HUD address share** (same rule as the pipeline's primary county); the **land share is shown separately**, never mixed in.
- A ZIP gets * on a county card whenever only part of its addresses is in that county – also when that county is its main county (e.g. 77083 is 62% Harris).
- HUD split UI is US-only → `components/us/` (CLAUDE.md §3c).
- Example on first load (77083) so the tool is never empty; map shapes load in idle time (light first load).

## SR decisions (2026-12-05)
- County cards: **one per launch state** (Harris, Los Angeles, Miami-Dade, Kings, Bergen), max 60 ZIPs + "and N more – all {state} ZIP codes" (state page link).
- Bulk: **HUD address share only** (land share stays on the single result).

## Notes
- Card count (e.g. Harris 240) = every ZIP with addresses in the county (incl. partial ones); "Other ZIP codes in …" on the result lists only ZIPs whose **main** county it is – the text says "(main county only)".
- County card / example table links are plain `<a>` (full load reads `?zip=` on start).

## Lighthouse
See the Lighthouse table in `HANDOFF.md` (2026-12-05 Step 3 Part B done note).

## 2026-12-06 Fixes before Step 4
- Right panel tabs "County details" | "Other ZIPs in {county} (N)" (`CountySide.tsx`). The list tab shows every ZIP whose main county it is, as chips (click → look up, back to details), with Excel / CSV / Copy ZIPs (`countyZipsExportTable`, notes say the main-county rule). No inner scroll: tool height 840 px, tighter card (checked with 77083, 77546, 06103 at 1280 + 1440).
- Export bar = the shared `components/ui/ExportBar.tsx` (`useCountyExports.ts`): details → Copy result, Map PNG, Share link; other ZIPs and bulk → Excel, CSV, Copy, Map PNG, Share link. A bulk share link carries the list (`#bulk&list=…`).

## 2026-12-06 UX pass
- Stats bar above the map (`CountyStats.tsx`): County | FIPS | ZIP code | Split (bulk: ZIPs found | Counties | Split ZIPs | Not found).
- Tabs are short and on one line: "Details" | "Other ZIPs · N". Details = share bars, 3 compact link buttons and one export row; only the shares box scrolls when a ZIP has many counties (checked with 77083, 77447, 77336, 90007, 07410 and 33133 at 1280 and 1440).
- Share bars (`components/us/CountyShareBars.tsx`, `ShareBar`): SVG track + fill with the same rounded ends, and the fill grows from 0 in 400 ms (CSS `@starting-style`; no animation with reduced motion). HUD and Census use the same bar.
- Bulk: textarea with line numbers. Table columns ZIP, County, Share; "Columns" adds City, FIPS, Other counties (`az-cols-county`). The table wraps text, so the panel does not grow. Bulk PNG fits every ZIP, and every ZIP is labelled (`PictureLabels.tsx`, `lib/map/picture-labels.ts`).

## 2026-12-06 Smart height
- Smart height: compact hides the FIPS / ZIP code cards (both in the stats bar), share rows on one line (name · bar · %), title + source on one line (full text on hover); shares scroll only with 4+ counties (`data-many`). Hint + panel foot via `HelpLine`.
- Compact by need: `space` slims the FIPS / ZIP cards (label + value on one line) and share rows; `dup` hides the cards; CT note goes into "State data note ?" in step `help`.

## 2026-12-06 Step 4 (location pages)
- `.ziplist`, `.more-zips`, `.bycounty` moved (pure move) from `styles/county.css` to `styles/pages.css`: the state / city pages use the same county cards (see 07).

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- Data line under the lead (`components/ui/DataLine.tsx`): "Data: HUD-USPS ZIP–County file {HUD version}, Census 2020 ZCTA–county land shares · updated {month year} · Data sources". `CountyHero` takes `dataLine`.

## 2026-12-08 SR visual review
- "ZIP codes by county" cards: left-aligned grid (second row starts at the left), shared `.bycounty` rule in `pages.css`.

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #1, #2: below 1024 px the "Details" card has its natural height: the shared phone cap on `.side-panel` (560 px + scroll) is lifted for `.side-panel:has(> .countybox)`, and the shrinking / scrolling `.share-box` (min 96 px) only applies from 1024 px (smart height). Phones and tablets: no inner scroll in the card, the ZIP map / radius / distance links sit above the export bar. The "Other ZIPs" tab keeps the 560 px list box. e2e `gui-audit.mjs` #1/#2 (390, 360, 768).
- #13: a failed lookup (wrong / unknown ZIP, empty field, data error) clears the old result (`fail()` in `useCountyTool.lookup`): the card shows "Enter a ZIP code", the map is empty and the Details export bar (Copy result / Map PNG / Share link) is not rendered without a result (`CountySide`). e2e `gui-audit.mjs` #13.
- #18: empty field or a city → "Enter a 5-digit ZIP code, like 77083." (this tool takes ZIP codes only).
- #20: the SVG map note for dots is "ZIPs shown as points"; "Many ZIPs: shown as points" only above `MAP_SHAPE_LIMIT` (2,500) area ZIPs; no note on an empty map (`pointsNote` in the shared `components/map/ZipMap.tsx`, all tools).
- A (SR 2026-12-10): a place name in the ZIP field: bare name in several states → "Did you mean" (same list as the other tools); "City, ST" (or a pick) → "Springfield, IL has 35 ZIP codes. Pick one to see its county." with up to 12 of its ZIP codes, most people first ("and N more"; `groupZipChoices` in `lib/search/map-search.ts`, `CountyChoices` in `useCountyTool`); a ZIP pick looks it up. Field `maxLength` 80 (was 20); it keeps `inputMode="numeric"` (ZIP-first tool, so phone keyboards stay numeric). Not a ZIP or place → "Enter a 5-digit ZIP code, like 77083." e2e `gui-audit.mjs` A, `county.mjs`.
- Review cleanup (2026-12-10): a place name goes through `placeAnswer` (`useCountyTool`); a failed data load shows the data error, not "Enter a 5-digit ZIP code". "Did you mean" list built by the shared `nameChoiceList` (`components/ui/ChoiceList.tsx`).
