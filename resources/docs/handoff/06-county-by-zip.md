# Handoff – County by ZIP code (Step 3, Part B)

| | |
|---|---|
| Route / scope | `/county-by-zip-code/` – `frontend/app/(us)/county-by-zip-code/page.tsx` (still the Step 0 stub), `components/county/*`, `components/us/*` (US-only HUD split UI) |
| Status | **In progress** – logic started, page and UI not built yet (see "What is left") |
| Last updated | 2026-12-05, step 3 part B (paused before /clear) |

## What it will do (plain English)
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

## What is left (exact list)
1. **`components/us/CountyShareBars.tsx`** (US-only): two separate lists – "Share of addresses by county" (source: HUD-USPS ZIP–County crosswalk, `splits.hudVersion`, e.g. 2026 Q2) and "Share of land by county" (Census 2020 ZCTA–county relationship file); bars as SVG `<rect width>` (no inline styles); PO Box ZIPs: "no land share (no area)"; ZIP not in the HUD file: say so; **Connecticut note** from `splits.note` (HUD = planning regions, land = old counties).
2. `components/county/CountyPanel.tsx` (tabs "One ZIP" / "Bulk list", ZIP field `inputmode="numeric"`, bulk textarea with line count), `CountyResult.tsx` (main county big, "Mostly – 61.7% of addresses; the rest is in …" / "whole ZIP in one county", FIPS + state with state FIPS, `CountyShareBars`, other ZIPs in the county as links `?zip=` (max 40 + "and N more"), links map / radius / distance, copy result), `BulkCountyTable.tsx` (ZIP, City, County, FIPS, Share %, Other counties; not-found rows and invalid pieces listed; 300 rows + "Show more"; `TableExportBar`), `CountyTool.tsx` (`PanelLayout` + `ZipMap`).
3. `lib/exports/county-export.ts`: header ZIP code, City, State, County, County FIPS, Address share %, Other counties; **text columns 0 and 4** (ZIP and FIPS keep leading zeros, e.g. 06037); About notes (HUD version, land source, CT note).
4. `lib/map/county-scene.ts`: single → ZIPs of the main county + the split's other counties, colored by county (`categoryPaint`), the ZIP outlined yellow, state shapes in idle time, home = main county box; bulk → found ZIPs as points colored by county. Map click on a ZIP = look it up.
5. Page `app/(us)/county-by-zip-code/page.tsx`: H1 "County by ZIP code: find the county for any ZIP", hero + checks, tool, data note (HUD vs land), ads, **ZIP codes by county** cards at build time (`countyCard`, split ZIPs marked *, link `?zip=`), **why ZIPs are split** (3 cards), FAQ (6, from the preview, checked against our data), CTA, WebApplication JSON-LD + BreadcrumbList. `components/county/content.ts`, `CountySections.tsx`.
6. Styles (shared file with the distance page).
7. **Vitest:** `countyAnswer` (split 77083, single-county ZIP, no HUD row), `othersText`, `formatShare`, `zipsInCounty`, `countyCard` (partial *, limit), county export (text columns 0 + 4, leading-zero FIPS), county scene.
8. **E2E suite `tests/e2e/county.mjs`** (add to `run-all.mjs`): 77083 split (two HUD bars, two land bars, labels + sources), single-county ZIP, **CT ZIP 06103** (planning region + note), leading-zero ZIPs (02108), PO Box ZIP (no land share), errors (4 / 6 digits, not found + hint, text), `?zip=` link + URL update, other-ZIP link, links to map / radius / distance, copy; bulk example, **1,000 ZIPs**, invalid pieces, not found, Excel (ZIP + FIPS text cells), CSV, copy table, `#bulk`; both maps (switch keeps camera, buttons never change the result); panels; 360 px light / dark; no console errors.
9. `edges.mjs`: add `/county-by-zip-code/`; `devcheck` already lists the page.
10. Lighthouse mobile ≥ 90 on an idle PC (3 runs, median), together with `/zip-code-distance/`, `/` and `/zip-code-map/`.
11. Update this file + `HANDOFF.md` status row; commit (do not push).

## Decisions and why
- **Main county = largest HUD address share** (same rule as the pipeline's primary county); the **land share is shown separately**, never mixed in.
- A ZIP gets * on a county card whenever only part of its addresses is in that county – also when that county is its main county (e.g. 77083 is 62% Harris).
- HUD split UI is US-only → `components/us/` (CLAUDE.md §3c).
- Example on first load (77083) so the tool is never empty; map shapes load in idle time (light first load).

## Open questions for SR
- Which counties for the "ZIP codes by county" cards? Proposal: one per launch state – Harris County TX (48201), Los Angeles County CA (06037), Miami-Dade County FL (12086), Kings County NY (36047), Bergen County NJ (34003) – max 60 ZIPs each with "and N more" (link to the state page). OK?
- Bulk: show the Census land share too (extra columns), or HUD address share only (preview)?

## Not confirmed yet (from Step 3 Part A)
- **Lighthouse mobile ≥ 90 for `/` and `/zip-code-map/` is still not confirmed** (last runs median 63 / 62 with benchmark index 290–450 – the PC was busy). Re-run on an idle PC.
