"""Paths, source URLs and constants for the AreaZips data pipeline (one place to change them)."""

from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parents[1]
RAW = SCRIPTS / "raw"  # downloads + intermediate files (git-ignored)
ENV_FILE = SCRIPTS / ".env.local"  # secrets, never read by Claude, never printed

FRONTEND = ROOT / "frontend"
PUBLIC_DATA = FRONTEND / "public" / "data"  # loaded by the browser
BUILD_DATA = FRONTEND / "data"  # used at build time only

# Secret names in .env.local (values are never printed).
CENSUS_KEY_NAME = "CENSUS_API_KEY"
HUD_TOKEN_NAME = "HUD_API_TOKEN"

# Public files: name in raw/ -> URL.
GEONAMES_URL = "https://download.geonames.org/export/zip/US.zip"
GAZETTEER_URL = (
    "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/"
    "2025_Gazetteer/2025_Gaz_zcta_national.zip"  # has 2020 ZCTAs; the 2020 edition still used 2010 ZCTAs
)
ZCTA_SHAPES_URL = "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip"
ZCTA_COUNTY_URL = (
    "https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/"
    "tab20_zcta520_county20_natl.txt"
)
STATES_URL = "https://www2.census.gov/geo/docs/reference/state.txt"
# City center points (GeoNames cities with population > 15,000), for "miles from city center".
CITIES_URL = "https://download.geonames.org/export/dump/cities15000.zip"
# Current county names (incl. Connecticut planning regions used by HUD since 2022).
COUNTIES_URL = (
    "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/"
    "2025_Gazetteer/2025_Gaz_counties_national.zip"
)

# APIs.
ACS_YEAR = 2024  # latest ACS 5-year on api.census.gov (2020-2024); 2025 returned 404 on 2026-12-05
ACS_URL = f"https://api.census.gov/data/{ACS_YEAR}/acs/acs5"
ACS_VARIABLES = {
    "pop": "B01003_001",  # total population
    "income": "B19013_001",  # median household income (dollars)
    "age": "B01002_001",  # median age
}
HUD_URL = "https://www.huduser.gov/hudapi/public/usps"
HUD_ZIP_COUNTY_TYPE = 2  # HUD API: 2 = ZIP to county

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
MAPSHAPER = "mapshaper@0.8.18"  # run with npx, pinned for repeatable output

# Point used as "ZIP location" for area ZIPs (those with a ZCTA):
#   "geonames" = GeoNames point (CLAUDE.md naming), "census" = Census ZCTA internal point
#   (always inside the shape). PO Box / unique ZIPs always use GeoNames.
#   SR decision 2026-12-05: "census".
AREA_POINT_SOURCE = "census"

SQ_METERS_PER_SQ_MILE = 2_589_988.110336

# Launch cities for build-time page facts (must match frontend/lib/locations.ts).
LAUNCH_STATES = ["ca", "tx", "fl", "ny", "nj"]
LAUNCH_CITIES = [
    ("ny", "new-york", "New York City"),
    ("il", "chicago", "Chicago"),
    ("tx", "dallas", "Dallas"),
    ("ga", "atlanta", "Atlanta"),
    ("ca", "los-angeles", "Los Angeles"),
    ("fl", "orlando", "Orlando"),
    ("fl", "miami", "Miami"),
    ("tn", "nashville", "Nashville"),
    ("nv", "las-vegas", "Las Vegas"),
    ("tx", "houston", "Houston"),
    ("az", "phoenix", "Phoenix"),
    ("wa", "seattle", "Seattle"),
    ("ca", "san-diego", "San Diego"),
    ("tx", "austin", "Austin"),
    ("tx", "san-antonio", "San Antonio"),
]
# City membership rules (shown on /data-sources/). Default: GeoNames place name = city name.
# New York City = the five boroughs, by the ZIP's primary county (SR decision 2026-12-05).
CITY_COUNTY_RULES = {
    "new-york": {
        "36061": "Manhattan (New York County)",
        "36047": "Brooklyn (Kings County)",
        "36081": "Queens (Queens County)",
        "36005": "The Bronx (Bronx County)",
        "36085": "Staten Island (Richmond County)",
    },
}
# City centers set by hand when the GeoNames point is not downtown (listed in sources.json).
CITY_CENTER_OVERRIDES = {
    "chicago": {
        "lat": 41.8819,
        "lng": -87.6278,
        "reason": "GeoNames point is in Pilsen, ~3 mi from the Loop; State & Madison is "
        "Chicago's street-numbering zero point downtown (SR decision 2026-12-05).",
    },
}
PLACE_NAME_RULE = "ZIPs whose GeoNames place name equals the city name, in the same state"
COUNTY_RULE = "ZIPs whose primary county (largest HUD address share) is one of the listed counties"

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
