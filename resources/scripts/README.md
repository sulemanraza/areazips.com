# resources/scripts/ – AreaZips data pipeline

Python scripts that download the public ZIP data, merge it and write the files the website uses.
Not shipped to the website. Details and decisions: `resources/docs/handoff/02-data-pipeline.md`.

## Setup (once)
```bash
cd resources/scripts
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows (macOS/Linux: .venv/bin/python)
```
Also needs **Node.js** for mapshaper (exact version in `package-lock.json`):
```bash
npm ci --ignore-scripts
```

## Secrets
Copy `.env.example` to `.env.local` (git-ignored) and fill in:
- `CENSUS_API_KEY` – free key from https://api.census.gov/data/key_signup.html
- `HUD_API_TOKEN` – free token from https://www.huduser.gov/hudapi/public/login

Never print, log or commit the values. Check that both are set (prints only True/False):
```bash
.venv/Scripts/python check_env.py
```
HUD blocks some non-US networks (HTTP 403). Then run `fetch_hud.py` with a **US VPN** on.

## Run
```bash
.venv/Scripts/python run_all.py              # everything (downloads, APIs, build, checks)
.venv/Scripts/python run_all.py --skip-api   # reuse saved ACS + HUD downloads in raw/
```
Steps (each can also run alone):

| Script | Does |
|---|---|
| `download_public.py` | GeoNames, Census gazetteers, ZCTA shapes, ZCTA–county file, state list, state outlines (1:20M) → `raw/` |
| `fetch_acs.py` | ACS 5-year population, income, age per ZCTA (Census API) → `raw/acs_zcta.json` |
| `fetch_hud.py` | HUD-USPS ZIP→county crosswalk, latest quarter → `raw/hud_zip_county.json` |
| `merge_zips.py` | one record per ZIP → `raw/zips_merged.json` |
| `write_public.py` | `frontend/public/data/us/zips/`, `county/`, `states.json`, `zip3.json` |
| `build_shapes.py` | `frontend/public/data/us/shapes/{st}.json` (simplified 12%, per state) + `shapes-detail/{zip3}.json` (full 1:500k detail, per ZIP3) + `shapes-detail/index.json` (box + gzip KB per file); TopoJSON via mapshaper |
| `build_neighbors.py` | `frontend/public/data/us/neighbors/{st}.json`: area ZIP → ZIPs whose ZCTA shapes share a border (national mapshaper topology, shared arcs) |
| `build_outline.py` | `frontend/public/data/us/states-outline.json`: state outlines (Census 1:20M), the ZIP map's first view |
| `build_names.py` | `frontend/public/data/us/names/{letter}.json`: city / county name → states (most people first), for searches without a state |
| `build_pages.py` | `frontend/data/us/pages/` facts for launch states and cities |
| `write_sources.py` | `frontend/data/us/sources.json` |
| `validate.py` | checks + spot-check table of 20 ZIPs (exit 1 on failure) |
| `make_icons.py` | favicon set (Step 0, not part of the data run) |

`raw/` holds downloads and intermediate files; it is git-ignored and can be deleted any time.

## When to re-run
New HUD quarter, new ACS 5-year release (usually December), or a GeoNames refresh. Update `ACS_YEAR`
in `config.py` when a newer ACS year exists, run everything, check `validate.py`, rebuild the site.
