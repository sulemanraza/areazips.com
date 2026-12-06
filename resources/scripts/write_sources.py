"""Write frontend/data/{country}/sources.json (feeds the /data-sources/ page and "Updated" dates).

URL, download date and version come from raw/manifest.json (written by the download steps);
name, licence and use are described here. Every number on the site must trace to one of these.
"""

from datetime import date

from common import MANIFEST, read_json, write_json
from config import (
    BUILD_DATA,
    COUNTY_RULE,
    DATA_LIMITS,
    MANUAL_CENTER,
    PLACE_NAME_RULE,
    ROOT,
    STATE_NOTES,
    ZIP_LOCATION_RULE,
)
from launch import city_counties, load_launch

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
        "used_for": "Map shapes: simplified per state for overview maps, full 1:500k detail per 3-digit ZIP prefix for zoomed-in maps (mapshaper); neighbor ZIPs = ZCTAs that share a border",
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
    "cities": {
        "name": "GeoNames cities with population over 15,000 (cities15000)",
        "publisher": "GeoNames",
        "licence": "CC BY 4.0",
        "licence_url": "https://creativecommons.org/licenses/by/4.0/",
        "version": "Continuously updated; version = download date",
        "used_for": "City center point of launch city pages (miles from city center)",
    },
    "state_shapes": {
        "name": "Cartographic Boundary File – States (1:20,000,000)",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "cb_2020_us_state_20m",
        "used_for": "State outlines on the ZIP code map before a state's ZIP shapes load",
    },
    "states": {
        "name": "State FIPS codes reference",
        "publisher": "U.S. Census Bureau",
        "licence": PUBLIC_DOMAIN,
        "version": "current",
        "used_for": "State names and FIPS codes",
    },
}


def rules() -> dict:
    """How ZIP fields and city lists are decided (for /data-sources/)."""
    cities = load_launch()["cities"]
    return {
        "zip_location": ZIP_LOCATION_RULE,
        "zip_type": "Area ZIP = has a 2020 ZCTA boundary; PO Box / unique = GeoNames ZIP without a ZCTA.",
        "primary_county": "County with the largest HUD total address share; else GeoNames county; else largest land part.",
        "city_default": PLACE_NAME_RULE,
        "city_exceptions": {
            city["slug"]: {"rule": COUNTY_RULE, "counties": counties}
            for city in cities
            if (counties := city_counties(city))
        },
        "city_center": "GeoNames cities15000 point of the city, unless listed as a manual override",
        "state_biggest_city": "Largest GeoNames cities15000 place of the state (GeoNames population); "
        "state pages measure 'miles from' that city's point",
        "downtown_zip": "Area ZIP with population > 0 and land area > 0.0 sq mi nearest to the city center (not building or "
        "government ZIPs without residents)",
        "city_center_overrides": {
            city["slug"]: {**city["center"], "type": MANUAL_CENTER} for city in cities if "center" in city
        },
    }


def main() -> None:
    print(f"Writing {(BUILD_DATA / 'sources.json').relative_to(ROOT)}")
    manifest = read_json(MANIFEST)
    missing = [key for key in SOURCES if key not in manifest]
    if missing:
        raise SystemExit(f"Not downloaded yet: {', '.join(missing)}")
    sources = []
    for key, info in SOURCES.items():
        entry = manifest[key]
        version = entry.get("version") or info.get("version")
        sources.append({"id": key, **info, "version": version, "url": entry["url"],
                        "downloaded_at": entry["downloaded_at"]})  # fmt: skip
    doc = {
        "generated_at": date.today().isoformat(),
        "sources": sources,
        "rules": rules(),
        "limits": DATA_LIMITS,
        "state_notes": STATE_NOTES,
    }
    write_json(BUILD_DATA / "sources.json", doc, compact=False)
    print(f"  {len(sources)} sources")


if __name__ == "__main__":
    main()
