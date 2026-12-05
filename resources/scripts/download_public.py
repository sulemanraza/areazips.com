"""Step 1 of the pipeline: download the public (no key) source files into raw/."""

import zipfile

from common import download
from config import (
    GAZETTEER_URL,
    GEONAMES_URL,
    RAW,
    CITIES_URL,
    COUNTIES_URL,
    STATES_URL,
    ZCTA_COUNTY_URL,
    ZCTA_SHAPES_URL,
)

SOURCES = [
    ("geonames", GEONAMES_URL, "geonames_US.zip"),
    ("gazetteer", GAZETTEER_URL, "2025_Gaz_zcta_national.zip"),
    ("zcta_shapes", ZCTA_SHAPES_URL, "cb_2020_us_zcta520_500k.zip"),
    ("zcta_county", ZCTA_COUNTY_URL, "tab20_zcta520_county20_natl.txt"),
    ("states", STATES_URL, "state.txt"),
    ("counties", COUNTIES_URL, "2025_Gaz_counties_national.zip"),
    ("cities", CITIES_URL, "cities15000.zip"),
]


def unzip(name: str, folder: str) -> None:
    """Extract a downloaded zip into raw/<folder>/ (once)."""
    target = RAW / folder
    if target.exists():
        return
    with zipfile.ZipFile(RAW / name) as archive:
        archive.extractall(target)


def main() -> None:
    print("Downloading public sources")
    for key, url, filename in SOURCES:
        download(key, url, filename)
    unzip("geonames_US.zip", "geonames")
    unzip("2025_Gaz_zcta_national.zip", "gazetteer")
    unzip("cb_2020_us_zcta520_500k.zip", "zcta_shapes")
    unzip("2025_Gaz_counties_national.zip", "counties")
    unzip("cities15000.zip", "cities")


if __name__ == "__main__":
    main()
