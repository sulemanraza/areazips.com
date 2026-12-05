"""Merge all sources into one record per ZIP (raw/zips_merged.json).

Rules (documented in resources/docs/handoff/02-data-pipeline.md):
- ZIP universe = GeoNames ZIPs + 2020 ZCTAs, in the 50 states + DC.
- type "area" = has a 2020 ZCTA shape; "po" = GeoNames ZIP without a ZCTA (PO Box / unique).
- state: HUD (USPS) state > GeoNames state > state of the ZCTA's largest county part.
- city: GeoNames place name; if missing, HUD's USPS preferred city (title case).
- point ("ZIP location"): Census ZCTA internal point for area ZIPs, GeoNames for PO Box ZIPs.
- county: HUD county with the largest address share > GeoNames county > largest land part.
Nothing is estimated: a value that no source has stays null.
"""

from common import write_json
from config import ACS_FIELDS, INCLUDED_STATES, MERGED_FILE
from load_sources import (
    load_acs,
    load_gazetteer,
    load_geonames,
    load_hud,
    load_land_shares,
    load_states,
)



def pick_state(geo, hud_rows, land, fips_to_state) -> str | None:
    """USPS state of the ZIP, by the priority in the module docstring."""
    if hud_rows:
        return hud_rows[0]["state"]
    if geo and geo["state"]:
        return geo["state"]
    if land:
        return fips_to_state.get(land[0][0][:2])
    return None


def pick_county(geo, hud_rows, land, state_fips) -> str | None:
    """Primary county FIPS (5 digits)."""
    if hud_rows:
        return hud_rows[0]["county"]
    if geo and geo["county_code"] and state_fips:
        return state_fips + geo["county_code"].zfill(3)
    return land[0][0] if land else None


def pick_city(geo, hud_rows) -> str | None:
    """GeoNames place name, else HUD city (HUD names are upper case, so they are title-cased)."""
    if geo and geo["place"]:
        return geo["place"]
    if hud_rows:
        return hud_rows[0]["city"].title()
    return None


def pick_point(geo, gaz) -> tuple[float | None, float | None]:
    """(lat, lng): Census internal point if the ZIP has a ZCTA, else the GeoNames point."""
    if gaz:
        return gaz["lat"], gaz["lng"]
    if geo:
        return geo["lat"], geo["lng"]
    return None, None


def build_record(zip_code: str, src: dict) -> dict | None:
    """One merged record, or None if outside the included states or without a location."""
    geo, gaz = src["geonames"].get(zip_code), src["gazetteer"].get(zip_code)
    hud_rows, land = src["hud"].get(zip_code, []), src["land"].get(zip_code, [])
    state = pick_state(geo, hud_rows, land, src["fips_to_state"])
    if state not in INCLUDED_STATES:
        return None
    lat, lng = pick_point(geo, gaz)
    if lat is None or lng is None:
        return None
    acs = src["acs"].get(zip_code, {}) if gaz else {}
    return {
        "zip": zip_code,
        "type": "area" if gaz else "po",
        "state": state,
        "city": pick_city(geo, hud_rows),
        "county": pick_county(geo, hud_rows, land, src["states"][state]["fips"]),
        "lat": lat,
        "lng": lng,
        "land_sqmi": gaz["land_sqmi"] if gaz else None,
        **{field: acs.get(field) for field in ACS_FIELDS},
        "hud": [[r["county"], r["tot"], r["res"]] for r in hud_rows],
        "land_shares": land,
    }


def load_all() -> dict:
    """Load every source once."""
    states = load_states()
    hud, hud_version = load_hud()
    return {
        "states": states,
        "fips_to_state": {v["fips"]: k for k, v in states.items()},
        "geonames": load_geonames(),
        "gazetteer": load_gazetteer(),
        "land": load_land_shares(),
        "hud": hud,
        "hud_version": hud_version,
        "acs": load_acs(),
    }


def main() -> None:
    print("Merging sources")
    src = load_all()
    universe = sorted(set(src["geonames"]) | set(src["gazetteer"]))
    records = [r for z in universe if (r := build_record(z, src))]
    hud_only = set(src["hud"]) - set(universe)
    write_json(MERGED_FILE, {"hud_version": src["hud_version"], "records": records})
    print(f"  {len(records)} ZIPs kept of {len(universe)} (GeoNames + ZCTA)")
    print(f"  {len(hud_only)} HUD ZIPs have no GeoNames/ZCTA location and are not included")


if __name__ == "__main__":
    main()
