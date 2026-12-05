# Handoff – Data pipeline

| | |
|---|---|
| Route / scope | `resources/scripts/` → `frontend/public/data/` (browser) and `frontend/data/` (build time) |
| Status | done |
| Last updated | 2026-12-05, step 1 (+ SR decisions: Census points, NYC boroughs, city centers; /simplify cleanup) |

## What it does (2–4 lines, plain English)
Downloads the public ZIP sources (GeoNames, Census, HUD), merges them into one record per ZIP for the 50 states + DC (40,977 ZIPs: 33,642 with a 2020 ZCTA boundary, 7,335 PO Box / unique), and writes small per-state files for the browser, simplified map shapes per state, facts for the 20 launch location pages, and `sources.json`. Nothing is estimated: missing values stay `null`.

## Files
| File | Purpose |
|---|---|
| `resources/scripts/config.py` | all paths, URLs, years, timeouts, constants; reads launch list from `frontend/data/us/launch.json` |
| `frontend/data/us/launch.json` | launch states/cities + city rules (`match.counties`, manual `center`) – shared with `frontend/lib/us/locations.ts`; read lazily by `resources/scripts/launch.py` |
| `resources/scripts/secrets_env.py`, `check_env.py` | load keys from `.env.local`; True/False check only |
| `resources/scripts/common.py` | download + manifest, JSON IO, `clean_zip()`, `load_merged()`, `records_by_state()`, `type_counts()` |
| `resources/scripts/download_public.py`, `fetch_acs.py`, `fetch_hud.py` | get sources into `raw/` |
| `resources/scripts/load_sources.py` | one reader per source |
| `resources/scripts/merge_zips.py` | merge rules → `raw/zips_merged.json` |
| `resources/scripts/write_public.py`, `build_shapes.py` | browser files |
| `resources/scripts/build_pages.py`, `write_sources.py` | build-time files |
| `resources/scripts/validate.py`, `run_all.py`, `README.md`, `requirements.txt` | checks, runner, how-to |

## Data it uses (outputs)
| Output | Content | Size (raw / gzip) |
|---|---|---|
| `public/data/zips/{st}.json` ×51 | all ZIPs of a state | total 3.3 MB / 1.25 MB; TX 209 / 72 KB |
| `public/data/county/{st}.json` ×51 | HUD address shares + Census land shares per ZIP | total 2.0 MB / 0.46 MB; TX 129 / 31 KB |
| `public/data/shapes/{st}.json` ×51 | TopoJSON ZCTA shapes, property `z` = ZIP | total 9.6 MB / 3.2 MB; TX 655 / 214 KB |
| `public/data/shapes-detail/{zip3}.json` ×891 | full-detail ZCTA shapes (no simplification of the 1:500k source), one file per 3-digit prefix, property `z` | total 49.8 MB / 19.9 MB gzip; median 19 KB gzip, largest 997 (AK) 150 KB; 021 Boston 13 KB, 770 Houston 28 KB |
| `public/data/shapes-detail/index.json` | prefix → `[west, south, east, north, gzip KB]` | 36 KB / 14 KB gzip |
| `public/data/us/neighbors/{st}.json` ×51 (Step 3) | `{v, state, zips:{zip:[neighbor ZIPs]}}` – area ZIPs whose 2020 ZCTA shapes share a border (shared arc in a national mapshaper topology); islands left out | total 1.77 MB / 381 KB gzip; TX 106 / 22.5 KB |
| `public/data/us/states-outline.json` (Step 3) | TopoJSON, layer `states`, property `st`; Census cb_2020_us_state_20m simplified 25% | 26.6 KB / 8.1 KB gzip |
| `public/data/us/names/{a–z}.json` ×26 (Step 3) | `{v, places:{name:[st…]}, counties:{name:[st…]}}`, names normalized like `normalizeName`, county without "County"/"Parish"/…, states by population | total 446 KB / 132 KB gzip; max 12.8 KB gzip |
| `public/data/states.json` | code, name, counts, bbox [W,S,E,N] | 5.5 / 2.1 KB |
| `public/data/zip3.json` | 3-digit prefix → state codes (which chunk to load) | 11.9 / 1.8 KB |
| `data/pages/{st}.json`, `{st}-{city}.json` ×20 | facts for launch states/cities | 497 KB total (build only) |
| `data/sources.json` | 9 sources (name, publisher, licence, version, URL, date, use) + `rules`, `limits`, `state_notes` | ~6 KB |

156 files in `public/data` (limit target 2,000; Cloudflare max 20,000).

**`zips/{st}.json` format:** `{v, state, fields, places[], counties[[fips,name]], rows[[...]]}`. Row order = `fields`: `zip` (string), `type` (0 area / 1 PO Box-unique), `place` (index into `places`), `county` (index into `counties`, primary county; this list holds only primary counties), `lat`, `lng`, `land_sqmi`, `pop`, `pop_moe`, `income`, `income_moe` (whole numbers), `age`, `age_moe` (decimals) (ACS; null if not published).
Note: `zips/` and `county/` files each have their **own** county index – never mix them. `land_sqmi` (and `largest_land.value` in page files) is written with one decimal, e.g. `13.0` (JS reads it as 13).
**`county/{st}.json`:** `{v, state, hud:"2026 Q2", land:"2020", counties[[fips,name]], zips:{zip:[hud[[countyIdx,totShare,resShare]], land[[countyIdx,landShare]]]}}` – shares 0..1, largest first; county indexes refer to this file's own `counties`.

## How it works (key logic only)
- ZIP universe = GeoNames ∪ 2020 ZCTAs, kept if state ∈ 50 + DC and a location exists (`merge_zips.build_record`).
- `type`: has a 2020 ZCTA → `area`; else `po` (PO Box / unique combined – no free licence-clean source splits them).
- State: HUD (USPS) state > GeoNames > largest county part. County: HUD largest address share > GeoNames > largest land part.
- City (place): GeoNames place name (all 40,977 had one; HUD city is a fallback only).
- ZIP location: Census 2020 ZCTA internal point for area ZIPs, GeoNames point for PO Box / unique ZIPs (`merge_zips.pick_point`).
- Shapes: whole country simplified once (`-simplify 12% keep-shapes`, mapshaper repaired 847 intersections) so borders stay shared, then split by state; quantization 1e5.
- **Detail level (2026-12-05, SR):** second mapshaper run on the same file without `-simplify` (`DETAIL_SIMPLIFY_PERCENT = "100%"`), split by `z.slice(0,3)`, quantization 1e6 per file (~0.1 m). Neighbors share exact source points, also across files (no gaps). Used by the street map from zoom 10 and later by the ZIP map page. Per view (≈1°×0.5°, zoom 10): Boston 10 files 76 KB, Houston 5 / 133 KB, NYC 31 / 253 KB, LA 22 / 232 KB, Chicago 11 / 142 KB, Dallas 8 / 204 KB, Atlanta 5 / 177 KB gzip. The browser loads only files in view and skips detail when they add up to > 300 KB (`DETAIL_MAX_KB`).
- **Limit of the source:** the 1:500k cartographic file is already generalized by the Census (clipped to the shoreline). Full-resolution TIGER/Line ZCTAs (`tl_2020_us_zcta520.zip`, 528 MB) follow every road but are **not** clipped to water (shapes cover harbors and lakes). Not used – would need SR approval (big download, water clipping step).
- City page membership (`build_pages.city_members`): GeoNames place name = city name in that state; **New York City** = ZIPs whose primary county is one of the five borough counties (`match.counties` in `frontend/data/us/launch.json`), with a `county_groups` list for the page's borough filter: Manhattan 146, Brooklyn 47, Queens 79, Bronx 25, Staten Island 14 = 311 ZIPs (211 area + 100 PO Box/unique).
- City center = GeoNames cities15000 point (`center` in each city page file) + `nearest_zip_to_center` (nearest area ZIP, for checking). A city with only PO Box ZIPs gets `null` (PO points are unreliable) and `build_pages.py` prints a WARNING.

## Decisions and why
- **Gazetteer 2025 edition** for ZCTAs: the "2020 Gazetteer" ZCTA file still uses 2010 ZCTAs (33,144) – it did not match the 2020 shapes/ACS. 2025 edition = 2020 ZCTAs (33,791).
- **Cartographic boundary file (1:500k)** instead of full TIGER/Line: same Census ZCTAs, already generalized and clipped to the shoreline, 66 MB instead of ~500 MB.
- **County names from 2025 county gazetteer**: HUD 2026 uses Connecticut planning regions (091xx), which are not in 2020 files. Census land shares stay on 2020 counties (CT old counties) – show them separately from HUD, as planned.
- **ACS 2024 5-year (2020–2024)** is the latest on the API (2025 → 404 on 2026-12-05). Negative Census codes (e.g. −666666666) → `null`.
- Per-state files instead of one national `zips.json` + `dict.json` (DATA.md allowed this): each page loads only its state; names are dictionary-encoded inside each file.
- **ZIP location = Census internal point for area ZIPs** (SR decision 2026-12-05). GeoNames points were on average 1.2 mi away, but 2,750 area ZIPs > 5 mi and 150 > 20 mi (GeoNames accuracy 1 = "estimated", worst in Alaska). PO Box ZIPs keep GeoNames (no Census point exists). CLAUDE.md and DATA.md updated.
- **New York City = five boroughs by county** (SR decision): GeoNames calls only Manhattan ZIPs "New York". Page title/H1 "New York City, NY ZIP Codes"; URL stays `/zip-codes/ny/new-york/`.
- **City centers from GeoNames cities15000** (SR decision), matched by name + state (largest population wins).
- **Connecticut note** (`STATE_NOTES` in `config.py`): written to `county/ct.json` (`note`) and `sources.json` (`state_notes.ct`) – show it on Connecticut pages and in the county tool.
- **Data limits** (`DATA_LIMITS` in `config.py` → `sources.json.limits`), incl. "Not included: APO/FPO military ZIPs and US territories".

## Tests and checks
`validate.py` (all pass): ZIPs are 5-digit strings; ACS counts/dollars are whole numbers (fails if an old `acs_zcta.json` with floats is reused); every ZIP has a state; all 33,642 area ZIPs have a shape; HUD shares sum to 100% ±2%; file count. Spot-check of 20 ZIPs (fixed seed, 20 states, incl. 01096/05489 leading zero and 78932/24141 split) printed by `validate.py`. After the switch to Census points, `validate.py` also prints a point table for the 20 ZIPs: all 19 area ZIPs use exactly the Census gazetteer point (moved 0.2–4.2 mi from GeoNames); the PO Box ZIP (87594) keeps GeoNames. A check fails if any area ZIP does not use the Census point. Population, land area and HUD split of 5 of them re-checked by a separate Census API query, the raw gazetteer and HUD single-ZIP API: all equal. Frontend `npm run check` still passes.

## Known issues / TODO
- 2 area ZIPs have no ACS row (11717, 11798) → population null. 597 ZCTAs have population 0 (real ACS value). Income null for 3,221 and median age null for 953 area ZIPs (ACS does not publish them for small areas).
- 1,625 PO Box / unique and 69 area ZIPs are not in the current HUD file (likely retired or special ZIPs): no HUD split; county comes from GeoNames.
- 49 HUD ZIPs have no GeoNames/ZCTA location → not included. 509 GeoNames military APO/FPO ZIPs, Puerto Rico and other territories (149 ZCTAs) are left out at launch.
- **Chicago center = manual override** State & Madison (41.8819, −87.6278) via `center` in `frontend/data/us/launch.json` (GeoNames point was in Pilsen); listed in `sources.json` → `rules.city_center_overrides` with type "manual override" and reason. Nearest area ZIP now 60602 (0.1 mi). Other 14 centers are downtown (nearest area ZIP ≤ 0.84 mi: 10007, 75270, 30334, 90013, 32801, 33101, 37219, 89101, 77002, 85003, 98164, 92132, 78701, 78205).
- Step 4: "downtown ZIP" answers = nearest area ZIP with population > 0 (not building/government ZIPs like 30334, 92132, 98164, 75270) – see HANDOFF.md.
- NYC primary county comes from HUD (largest address share); a ZIP split across a borough line counts in one borough only.
- Shapes for big states are 130–214 KB gzipped; if Step 4 needs lighter maps, lower `SIMPLIFY_PERCENT`.
- `frontend/data/` is excluded from Prettier (generated).

## How to change common things
- Refresh data (new HUD quarter / ACS year): set `ACS_YEAR` in `config.py`, run `run_all.py` (HUD may need US VPN), check `validate.py`, rebuild the site.
- Add a launch city: add a row to `frontend/data/us/launch.json` (one place for site + pipeline), then `build_pages.py`.
- Change map detail: `SIMPLIFY_PERCENT` / `TOPO_QUANTIZATION` (overview) and `DETAIL_SIMPLIFY_PERCENT` / `DETAIL_QUANTIZATION` (detail) in `config.py`, then `build_shapes.py` (writes both levels + index; validate.py checks every area ZIP is in both).
