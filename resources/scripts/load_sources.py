"""Readers for the raw files. Each returns plain dicts keyed by 5-digit ZIP / FIPS strings."""

import csv
from collections import defaultdict
from functools import cache

from common import clean_zip, num_or_none, read_json
from config import (
    AREA_DECIMALS,
    COORD_DECIMALS,
    COUNTRY,
    PUBLIC_SOURCES,
    RAW,
    SHARE_DECIMALS,
    SQ_METERS_PER_SQ_MILE,
    ZCTA_COUNTY_FILE,
)


def read_table(path, delimiter: str) -> list[dict]:
    """Read a delimited text file with a header row (strips BOM and padded names/values)."""
    with open(path, encoding="utf-8-sig", newline="") as handle:
        reader = csv.reader(handle, delimiter=delimiter)
        header = [name.strip() for name in next(reader)]
        return [dict(zip(header, (v.strip() for v in row))) for row in reader if row]


@cache
def zcta_county_rows() -> list[dict]:
    """Census 2020 ZCTA-county relationship rows (read once; used for names and land shares)."""
    return read_table(ZCTA_COUNTY_FILE, "|")


@cache
def load_states() -> dict[str, dict]:
    """USPS code -> {fips, name} from the Census state reference file."""
    rows = read_table(RAW / PUBLIC_SOURCES["states"][1], "|")
    return {r["STUSAB"]: {"fips": r["STATE"], "name": r["STATE_NAME"]} for r in rows}


@cache
def load_county_names() -> dict[str, str]:
    """County FIPS -> name. 2020 names first, then current names (CT planning regions) on top."""
    names = {}
    for row in zcta_county_rows():
        names[row["GEOID_COUNTY_20"]] = row["NAMELSAD_COUNTY_20"]
    for row in read_table(next((RAW / "counties").glob("*.txt")), "|"):
        names[row["GEOID"]] = row["NAME"]
    return names


@cache
def load_geonames() -> dict[str, dict]:
    """GeoNames US postal codes: ZIP -> {place, state, county_code, lat, lng}."""
    columns = ["country", "zip", "place", "state_name", "state", "county_name", "county_code",
               "a3", "a3code", "lat", "lng", "accuracy"]  # fmt: skip
    result = {}
    with open(RAW / "geonames" / "US.txt", encoding="utf-8") as handle:
        for line in handle:
            row = dict(zip(columns, line.rstrip("\n").split("\t")))
            zip_code = clean_zip(row["zip"])
            if not zip_code or zip_code in result:
                continue
            result[zip_code] = {
                "place": row["place"],
                "state": row["state"],
                "county_code": row["county_code"],
                "lat": num_or_none(row["lat"], COORD_DECIMALS),
                "lng": num_or_none(row["lng"], COORD_DECIMALS),
            }
    return result


@cache
def load_gazetteer() -> dict[str, dict]:
    """ZCTA gazetteer (2025 edition = 2020 ZCTAs): ZCTA -> {land_sqmi, lat, lng} (internal point)."""
    path = next((RAW / "gazetteer").glob("*.txt"))
    result = {}
    for row in read_table(path, "|"):
        zcta = clean_zip(row["GEOID"])
        result[zcta] = {
            "land_sqmi": round(float(row["ALAND"]) / SQ_METERS_PER_SQ_MILE, AREA_DECIMALS),
            "lat": num_or_none(row["INTPTLAT"], COORD_DECIMALS),
            "lng": num_or_none(row["INTPTLONG"], COORD_DECIMALS),
        }
    return result


def load_land_shares() -> dict[str, list[list]]:
    """Census 2020 ZCTA-county relationship: ZCTA -> [[county, land share 0..1], ...] (largest first)."""
    parts = defaultdict(list)
    for row in zcta_county_rows():
        zcta = clean_zip(row["GEOID_ZCTA5_20"]) if row["GEOID_ZCTA5_20"] else None
        if not zcta:
            continue  # county pieces outside any ZCTA
        total = float(row["AREALAND_ZCTA5_20"] or 0)
        part = float(row["AREALAND_PART"] or 0)
        share = round(part / total, SHARE_DECIMALS) if total > 0 else None
        parts[zcta].append([row["GEOID_COUNTY_20"], share])
    for rows in parts.values():
        rows.sort(key=lambda r: -(r[1] or 0))
    return dict(parts)


def load_hud() -> tuple[dict[str, list[dict]], str]:
    """HUD ZIP-county rows grouped by ZIP (largest address share first) + 'YYYY Qn'."""
    data = read_json(RAW / "hud_zip_county.json")
    grouped = defaultdict(list)
    for row in data["rows"]:
        grouped[row["zip"]].append(row)
    for rows in grouped.values():
        rows.sort(key=lambda r: -(r["tot"] or 0))
    return dict(grouped), f"{data['year']} Q{data['quarter']}"


def load_city_centers() -> dict[tuple[str, str], dict]:
    """GeoNames cities15000, COUNTRY only: (STATE, name) -> {lat, lng, geonameid}; biggest city wins."""
    centers = {}
    with open(RAW / "cities" / "cities15000.txt", encoding="utf-8") as handle:
        for line in handle:
            cols = line.rstrip("\n").split("\t")
            if cols[8] != COUNTRY:
                continue
            key, population = (cols[10], cols[1]), int(cols[14] or 0)
            if key not in centers or population > centers[key]["population"]:
                centers[key] = {"lat": float(cols[4]), "lng": float(cols[5]),
                                "geonameid": cols[0], "population": population}  # fmt: skip
    return centers


def load_acs() -> dict[str, dict]:
    """ACS 5-year values per ZCTA (see fetch_acs.py)."""
    return read_json(RAW / "acs_zcta.json")
