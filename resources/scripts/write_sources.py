"""Write frontend/data/sources.json (feeds the /data-sources/ page and "Updated" dates).

URL, download date and version come from raw/manifest.json (written by the download steps);
name, licence and use are described here. Every number on the site must trace to one of these.
"""

from datetime import date

from common import read_json, write_json
from config import BUILD_DATA, RAW

PUBLIC_DOMAIN = "Public domain (U.S. Government work)"

# key in manifest -> fixed description
SOURCES = {
    "geonames": {
        "name": "GeoNames US postal codes",
        "publisher": "GeoNames",
        "licence": "CC BY 4.0",
        "licence_url": "https://creativecommons.org/licenses/by/4.0/",
        "version": "Continuously updated; version = download date",
        "used_for": "ZIP list, place (city) name, ZIP location point, PO Box / unique ZIPs",
    },
    "gazetteer": {
        "name": "Census Gazetteer – ZIP Code Tabulation Areas (2025 edition, 2020 ZCTAs)",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "2025 Gazetteer, 2020 ZCTA boundaries",
        "used_for": "Land area per ZCTA; which ZIPs have a ZCTA boundary",
    },
    "zcta_shapes": {
        "name": "Cartographic Boundary File – 2020 ZCTAs (1:500,000)",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "cb_2020_us_zcta520_500k",
        "used_for": "Map shapes (simplified with mapshaper, split by state)",
    },
    "zcta_county": {
        "name": "2020 ZCTA to County Relationship File",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "2020",
        "used_for": "Share of each ZCTA's land area in each county",
    },
    "acs": {
        "name": "American Community Survey 5-year estimates, by ZCTA",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "used_for": "Population (B01003), median household income (B19013), median age (B01002), with margins of error",
    },
    "hud": {
        "name": "HUD-USPS ZIP Code Crosswalk (ZIP to county)",
        "publisher": "U.S. Department of Housing and Urban Development (HUD), from USPS data",
        "licence": "U.S. Government data, HUD User API terms of use",
        "licence_url": "https://www.huduser.gov/portal/dataset/uspszip-api.html",
        "used_for": "County of each ZIP and share of addresses (total and residential) in each county",
    },
    "counties": {
        "name": "Census Gazetteer – Counties (2025 edition)",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "2025",
        "used_for": "Current county names (incl. Connecticut planning regions)",
    },
    "states": {
        "name": "State FIPS codes reference",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "current",
        "used_for": "State names and FIPS codes",
    },
}


def main() -> None:
    print("Writing frontend/data/sources.json")
    manifest = read_json(RAW / "manifest.json")
    missing = [key for key in SOURCES if key not in manifest]
    if missing:
        raise SystemExit(f"Not downloaded yet: {', '.join(missing)}")
    sources = []
    for key, info in SOURCES.items():
        entry = manifest[key]
        version = entry.get("version") or info.get("version")
        sources.append({"id": key, **info, "version": version, "url": entry["url"],
                        "downloaded_at": entry["downloaded_at"]})  # fmt: skip
    doc = {"generated_at": date.today().isoformat(), "sources": sources}
    write_json(BUILD_DATA / "sources.json", doc, compact=False)
    print(f"  {len(sources)} sources")


if __name__ == "__main__":
    main()
