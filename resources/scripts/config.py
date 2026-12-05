"""Paths, source URLs and constants for the AreaZips data pipeline (one place to change them)."""

from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parents[1]
RAW = SCRIPTS / "raw"  # downloads + intermediate files (git-ignored)
ENV_FILE = SCRIPTS / ".env.local"  # secrets, never read by Claude, never printed
MERGED_FILE = RAW / "zips_merged.json"  # one record per ZIP (merge_zips.py)

# Country of this dataset (ISO 3166-1 alpha-2), same as COUNTRY in frontend/lib/data/country.ts.
# AreaZips may add other countries later (as /uk/, /ca/ subfolders); keep country-specific
# values keyed on this, not hard-coded. Its data lives in a folder named after it ("us").
COUNTRY = "US"
COUNTRY_DIR = COUNTRY.lower()

FRONTEND = ROOT / "frontend"
PUBLIC_DATA = FRONTEND / "public" / "data" / COUNTRY_DIR  # loaded by the browser
BUILD_DATA = FRONTEND / "data" / COUNTRY_DIR  # used at build time only

# Secret names in .env.local (values are never printed).
CENSUS_KEY_NAME = "CENSUS_API_KEY"
HUD_TOKEN_NAME = "HUD_API_TOKEN"

# Public downloads: key -> (URL, file name in raw/, folder to unzip into or None).
PUBLIC_SOURCES = {
    "geonames": (f"https://download.geonames.org/export/zip/{COUNTRY}.zip", f"geonames_{COUNTRY}.zip", "geonames"),
    # 2025 edition = 2020 ZCTAs (the "2020 Gazetteer" ZCTA file still had 2010 ZCTAs).
    "gazetteer": (
        "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip",
        "2025_Gaz_zcta_national.zip",
        "gazetteer",
    ),
    "zcta_shapes": (
        "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip",
        "cb_2020_us_zcta520_500k.zip",
        "zcta_shapes",
    ),
    "zcta_county": (
        "https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt",
        "tab20_zcta520_county20_natl.txt",
        None,
    ),
    "states": ("https://www2.census.gov/geo/docs/reference/state.txt", "state.txt", None),
    # Current county names (incl. Connecticut planning regions used by HUD since 2022).
    "counties": (
        "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_counties_national.zip",
        "2025_Gaz_counties_national.zip",
        "counties",
    ),
    # City center points (GeoNames cities with population > 15,000).
    "cities": ("https://download.geonames.org/export/dump/cities15000.zip", "cities15000.zip", "cities"),
    # State outlines (1:20 million): the ZIP map's light first view, before any ZIP shapes load.
    "state_shapes": (
        "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_state_20m.zip",
        "cb_2020_us_state_20m.zip",
        "state_shapes",
    ),
}  # fmt: skip
ZCTA_COUNTY_FILE = RAW / PUBLIC_SOURCES["zcta_county"][1]
SHAPEFILE = RAW / "zcta_shapes" / "cb_2020_us_zcta520_500k.shp"
STATE_SHAPEFILE = RAW / "state_shapes" / "cb_2020_us_state_20m.shp"

# APIs.
ACS_YEAR = 2024  # latest ACS 5-year on api.census.gov (2020-2024); 2025 returned 404 on 2026-12-05
ACS_URL = f"https://api.census.gov/data/{ACS_YEAR}/acs/acs5"
ACS_VARIABLES = {
    "pop": "B01003_001",  # total population
    "income": "B19013_001",  # median household income (dollars)
    "age": "B01002_001",  # median age (the only non-integer value)
}
ACS_FIELDS = [name for key in ACS_VARIABLES for name in (key, f"{key}_moe")]
ACS_DECIMAL_FIELDS = {"age", "age_moe"}  # every other ACS value is a whole number (count, dollars)
HUD_URL = "https://www.huduser.gov/hudapi/public/usps"
HUD_ZIP_COUNTY_TYPE = 2  # HUD API: 2 = ZIP to county

# Request timeouts (seconds): national API answers are large and slow.
DOWNLOAD_TIMEOUT = 120

# Largest public download is the ZCTA shapefile zip (~64 MB); anything far bigger is wrong.
MAX_DOWNLOAD_BYTES = 200 * 1024 * 1024

# Local mapshaper (pinned in package-lock.json, no download at run time).
MAPSHAPER_JS = SCRIPTS / "node_modules" / "mapshaper" / "bin" / "mapshaper"
ACS_TIMEOUT = 300
HUD_TIMEOUT = 600

# 50 states + DC. Territories and military (APO/FPO) codes are left out at launch.
INCLUDED_STATES = {
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL",
    "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE",
    "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD",
    "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
}  # fmt: skip

# Rounding (DATA.md): coordinates 5 decimals, land area 0.1 sq mi.
COORD_DECIMALS = 5
AREA_DECIMALS = 1
SHARE_DECIMALS = 4  # HUD / land shares, 0..1

# Map shapes: keep this share of vertices (mapshaper -simplify), then quantize.
SIMPLIFY_PERCENT = "12%"
TOPO_QUANTIZATION = 100000
# Detailed shapes (zoomed-in street map, ZIP map page): every vertex of the 1:500k source
# ("100%" = no simplification), split by ZIP3 so one view loads only a few small files.
DETAIL_SIMPLIFY_PERCENT = "100%"
DETAIL_QUANTIZATION = 1000000
# State outlines for the ZIP map's first view (states-outline.json): coarse is enough there.
OUTLINE_SIMPLIFY_PERCENT = "25%"
OUTLINE_QUANTIZATION = 10000

# County name endings removed for the county search index (same list as frontend/lib/us/county-name.ts).
COUNTY_SUFFIXES = (" City and Borough", " Planning Region", " Census Area", " Municipality", " Borough",
                   " County", " Parish")  # fmt: skip

SQ_METERS_PER_SQ_MILE = 2_589_988.110336

# Launch states/cities: one shared list with the website (frontend/lib/us/locations.ts), see launch.py.
LAUNCH_FILE = BUILD_DATA / "launch.json"  # launch states/cities, shared with frontend/lib/us/locations.ts

# Texts for /data-sources/ (via sources.json). ZIP location: area ZIPs use the Census ZCTA
# internal point, PO Box / unique ZIPs the GeoNames point (SR decision 2026-12-05).
ZIP_LOCATION_RULE = (
    "ZIPs with a ZCTA boundary: Census internal point of the 2020 ZCTA (inside the shape). "
    "PO Box and unique ZIPs: GeoNames point."
)
PLACE_NAME_RULE = "ZIPs whose GeoNames place name equals the city name, in the same state"
COUNTY_RULE = "ZIPs whose primary county (largest HUD address share) is one of the listed counties"
MANUAL_CENTER = "manual override"

# Data notes shown on pages of a state (and in sources.json).
STATE_NOTES = {
    "ct": (
        "Connecticut: the HUD address shares use the 9 planning regions that replaced counties "
        "in 2022; the Census land shares use the 8 former counties of 2020."
    ),
}

# Shown on /data-sources/ under "limits".
DATA_LIMITS = [
    "Map shapes are Census ZCTAs (2020), not official USPS delivery areas.",
    "Distances are straight-line, not driving distances.",
    "Population, income and age are ACS 5-year estimates for ZCTAs, with margins of error.",
    "PO Box and unique ZIPs have no shape; they are shown as points.",
    "Not included: APO/FPO military ZIPs and US territories (Puerto Rico, Guam, "
    "US Virgin Islands, American Samoa, Northern Mariana Islands).",
]

MIN_CITY_ZIPS = 5  # fewer ZIPs than this -> page gets noindex (PAGES.md)

# validate.py
MAX_PUBLIC_FILES = 2000  # DATA.md target (Cloudflare hard limit is 20,000 per deploy)
SHARE_TOLERANCE = 0.02  # HUD shares per ZIP must sum to 1 ± this
