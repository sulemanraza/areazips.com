# AreaZips – data pipeline

Scripts in `resources/scripts/` (Python 3, run locally or in CI, not shipped). Output: `public/data/{cc}/` (loaded by the browser) and `data/{cc}/` (used at build time), `{cc}` = lowercase country code from `COUNTRY` in `config.py` (`us` today; SR 2026-12-05). The launch list `data/us/launch.json` stays outside the country folder. Keep source, licence, version and download date of every file in `data/{cc}/sources.json` (feeds `/data-sources/`). Paths below are relative to the country folder (e.g. `public/data/us/shapes/tx.json`).

> The Claude Code workspace may not reach GeoNames/Census/HUD (network allowlist). Plan B: SR runs the scripts on his computer, or downloads the files and puts them in `resources/scripts/raw/`.

## Sources
1. **GeoNames US postal codes** – https://download.geonames.org/export/zip/US.zip (CC BY 4.0): ZIP, place name, state, county name + code, lat/lng (used as ZIP location only for PO Box / unique ZIPs).
2. **Census ZCTA Gazetteer, 2025 edition (= 2020 ZCTAs)** – ZCTA internal point (= "ZIP location" for ZIPs with a boundary), ALAND/AWATER. Note: the "2020 Gazetteer" ZCTA file still has 2010 ZCTAs – do not use it.
3. **Census 2020 ZCTA cartographic boundary file (cb_2020_us_zcta520_500k)** – boundaries → mapshaper `-simplify 10-15% keep-shapes` → split per state (ZCTA→state by HUD/relationship majority) → also per city page if useful.
4. **ACS 5-year (latest)** via api.census.gov (key in `.env.local`): `B01003_001E/M` population, `B19013_001E/M` median household income, `B01002_001E/M` median age, for `zip code tabulation area:*`. Label "ZCTA estimate, ACS 5-year {years}".
5. **HUD-USPS ZIP–County crosswalk** (latest quarter, token in `.env.local`): county list per ZIP with address share (TOT_RATIO; also RES_RATIO).
6. **Census 2020 ZCTA–county relationship file**: land share per county (show separately from HUD).
7. **GeoNames cities15000** (CC BY 4.0) – city center point for launch city pages ("miles from city center").
8. **Census 2025 county gazetteer** – current county names (incl. Connecticut planning regions used by HUD).
9. **ZIP type**: in GeoNames but not a ZCTA → "PO Box / unique" (point only). Look for a free, licence-clean source to split PO Box vs Unique; else keep combined and say so.

## Outputs (compact, dictionary-encoded JSON)
| File | Content | Approx. count |
|---|---|---|
| `public/data/zips.json` | all ZIPs: zip, type, place id, state, county id, lat, lng, land, pop (+MOE), income, age | 1 file (~1–2 MB, gzipped smaller) – or split per state if too big |
| `public/data/dict.json` | place names, county names + FIPS, state codes | 1 |
| `public/data/shapes/{st}.json` | simplified ZCTA polygons per state (TopoJSON or quantized coords) | 51 |
| `public/data/county/{st}.json` | HUD shares + Census land shares per ZIP | 51 |
| `data/pages/{st}.json`, `data/pages/{st}-{city}.json` | precomputed facts for location pages (counts, ranges, largest, FAQ facts, nearby) | ~20 at launch |
| `data/sources.json` | name, url, licence, version, downloaded_at, notes | 1 |
Total files < 2,000 (Cloudflare limit 20,000 per deploy).

## Rules
- ZIP codes are **strings** everywhere (leading zeros). Never parse to int.
- Round coordinates to 4–5 decimals; areas to 0.1 sq mi; keep MOE.
- ZIP location = Census 2020 ZCTA internal point for ZIPs with a boundary (always inside the shape); GeoNames point for PO Box / unique ZIPs (SR decision 2026-12-05).
- City membership = GeoNames place name for the ZIP. Exception: **New York City = ZIPs whose primary county is New York, Kings, Queens, Bronx or Richmond** (five boroughs, borough filter on the page). Both rules are in `data/sources.json` → `/data-sources/`.
- Connecticut: HUD shares use the 2022 planning regions, Census land shares the 2020 counties – show the note from `sources.json` (`state_notes.ct`) on Connecticut pages.
- Not included: APO/FPO military ZIPs and US territories (Puerto Rico, Guam, US Virgin Islands, American Samoa, Northern Mariana Islands) – listed under data limits.
- Validate: every ZCTA has a shape; every ZIP has a state; HUD shares per ZIP sum to ~100%; spot-check 20 random ZIPs by hand against the sources (write the list in the PR).
- Rebuild the data when ACS / HUD release new files; update "Updated {month year}" on pages from `sources.json`.
