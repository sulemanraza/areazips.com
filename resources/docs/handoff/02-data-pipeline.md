# Handoff – Data pipeline

| | |
|---|---|
| Route / scope | `resources/scripts/` → `frontend/public/data/` (browser) and `frontend/data/` (build time) |
| Status | done (one open decision: point source, see Decisions) |
| Last updated | 2026-12-05, step 1 |

## What it does (2–4 lines, plain English)
Downloads the public ZIP sources (GeoNames, Census, HUD), merges them into one record per ZIP for the 50 states + DC (40,977 ZIPs: 33,642 with a 2020 ZCTA boundary, 7,335 PO Box / unique), and writes small per-state files for the browser, simplified map shapes per state, facts for the 20 launch location pages, and `sources.json`. Nothing is estimated: missing values stay `null`.

## Files
| File | Purpose |
|---|---|
| `resources/scripts/config.py` | all paths, URLs, years, constants (incl. launch cities) |
| `resources/scripts/secrets_env.py`, `check_env.py` | load keys from `.env.local`; True/False check only |
| `resources/scripts/common.py` | download + manifest, JSON IO, `clean_zip()` |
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
| `public/data/states.json` | code, name, counts, bbox [W,S,E,N] | 5.5 / 2.1 KB |
| `public/data/zip3.json` | 3-digit prefix → state codes (which chunk to load) | 11.9 / 1.8 KB |
| `data/pages/{st}.json`, `{st}-{city}.json` ×20 | facts for launch states/cities | 497 KB total (build only) |
| `data/sources.json` | 8 sources: name, publisher, licence, version, URL, download date, use | 3.7 KB |

156 files in `public/data` (limit target 2,000; Cloudflare max 20,000).

**`zips/{st}.json` format:** `{v, state, fields, places[], counties[[fips,name]], rows[[...]]}`. Row order = `fields`: `zip` (string), `type` (0 area / 1 PO Box-unique), `place` (index into `places`), `county` (index into `counties`, primary county), `lat`, `lng`, `land_sqmi`, `pop`, `pop_moe`, `income`, `income_moe`, `age`, `age_moe` (ACS; null if not published).
**`county/{st}.json`:** `{v, state, hud:"2026 Q2", land:"2020", counties[[fips,name]], zips:{zip:[hud[[countyIdx,totShare,resShare]], land[[countyIdx,landShare]]]}}` – shares 0..1, largest first; county indexes refer to this file's own `counties`.

## How it works (key logic only)
- ZIP universe = GeoNames ∪ 2020 ZCTAs, kept if state ∈ 50 + DC and a location exists (`merge_zips.build_record`).
- `type`: has a 2020 ZCTA → `area`; else `po` (PO Box / unique combined – no free licence-clean source splits them).
- State: HUD (USPS) state > GeoNames > largest county part. County: HUD largest address share > GeoNames > largest land part.
- City (place): GeoNames place name (all 40,977 had one; HUD city is a fallback only).
- Shapes: whole country simplified once (`-simplify 12% keep-shapes`, mapshaper repaired 847 intersections) so borders stay shared, then split by state; quantization 1e5.
- City page membership = GeoNames place name equals the city name in that state (`build_pages.city_page`).

## Decisions and why
- **Gazetteer 2025 edition** for ZCTAs: the "2020 Gazetteer" ZCTA file still uses 2010 ZCTAs (33,144) – it did not match the 2020 shapes/ACS. 2025 edition = 2020 ZCTAs (33,791).
- **Cartographic boundary file (1:500k)** instead of full TIGER/Line: same Census ZCTAs, already generalized and clipped to the shoreline, 66 MB instead of ~500 MB.
- **County names from 2025 county gazetteer**: HUD 2026 uses Connecticut planning regions (091xx), which are not in 2020 files. Census land shares stay on 2020 counties (CT old counties) – show them separately from HUD, as planned.
- **ACS 2024 5-year (2020–2024)** is the latest on the API (2025 → 404 on 2026-12-05). Negative Census codes (e.g. −666666666) → `null`.
- Per-state files instead of one national `zips.json` + `dict.json` (DATA.md allowed this): each page loads only its state; names are dictionary-encoded inside each file.
- **Open decision – point source ("ZIP location")**: `AREA_POINT_SOURCE = "geonames"` in `config.py` (CLAUDE.md naming). GeoNames points are on average 1.2 mi from the Census internal point, but 2,750 area ZIPs are > 5 mi away and 150 > 20 mi (mostly GeoNames accuracy 1 = "estimated", worst in Alaska). Switching to `"census"` puts every area ZIP's point inside its own shape; PO Box ZIPs keep GeoNames. SR decides; then re-run with `--skip-api`.

## Tests and checks
`validate.py` (all pass): ZIPs are 5-digit strings; every ZIP has a state; all 33,642 area ZIPs have a shape; HUD shares sum to 100% ±2%; file count. Spot-check of 20 ZIPs (fixed seed, 20 states, incl. 01096/05489 leading zero and 78932/24141 split) printed by `validate.py`. Population, land area and HUD split of 5 of them re-checked by a separate Census API query, the raw gazetteer and HUD single-ZIP API: all equal. Frontend `npm run check` still passes.

## Known issues / TODO
- 2 area ZIPs have no ACS row (11717, 11798) → population null. 597 ZCTAs have population 0 (real ACS value). Income null for 3,221 and median age null for 953 area ZIPs (ACS does not publish them for small areas).
- 1,625 PO Box / unique and 69 area ZIPs are not in the current HUD file (likely retired or special ZIPs): no HUD split; county comes from GeoNames.
- 49 HUD ZIPs have no GeoNames/ZCTA location → not included. 509 GeoNames military APO/FPO ZIPs, Puerto Rico and other territories (149 ZCTAs) are left out at launch.
- **"New York" city page = 146 ZIPs whose GeoNames place is "New York" – that is Manhattan only.** Brooklyn, Bronx, Staten Island and Queens neighborhoods have their own place names. Needs a decision before Step 4 (rename page, or add a borough rule).
- City center point for "miles from city center" is not in any current source (add a source in Step 4 or leave out).
- Shapes for big states are 130–214 KB gzipped; if Step 4 needs lighter maps, lower `SIMPLIFY_PERCENT`.
- `frontend/data/` is excluded from Prettier (generated).

## How to change common things
- Refresh data (new HUD quarter / ACS year): set `ACS_YEAR` in `config.py`, run `run_all.py` (HUD may need US VPN), check `validate.py`, rebuild the site.
- Add a launch city: add it to `LAUNCH_CITIES` in `config.py` **and** `frontend/lib/locations.ts`, then `build_pages.py`.
- Change map detail: `SIMPLIFY_PERCENT` / `TOPO_QUANTIZATION` in `config.py`, then `build_shapes.py`.
