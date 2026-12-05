"""Precompute facts for launch location pages: frontend/data/pages/{st}.json and {st}-{city}.json.

Only counts, ranges and maxima of real values – no estimates. The population total is the
sum of ZCTA population estimates (ACS) and must be labelled that way on the page.
City membership: GeoNames place name = city name (same state), except cities in
CITY_COUNTY_RULES (New York City = five borough counties). City center = GeoNames cities15000.
"""

from collections import Counter

from common import miles_between, read_json, write_json
from config import (
    BUILD_DATA,
    CITY_CENTER_OVERRIDES,
    CITY_COUNTY_RULES,
    COUNTY_RULE,
    LAUNCH_CITIES,
    LAUNCH_STATES,
    MIN_CITY_ZIPS,
    PLACE_NAME_RULE,
    RAW,
)
from load_sources import load_city_centers, load_county_names, load_states

OUT_DIR = BUILD_DATA / "pages"


def top_by(records: list, field: str) -> dict | None:
    """ZIP with the largest value of `field` (ignores missing values)."""
    known = [r for r in records if r[field] is not None]
    if not known:
        return None
    best = max(known, key=lambda r: r[field])
    value = best[field]
    if isinstance(value, float) and value.is_integer():
        value = int(value)  # counts are whole numbers
    return {"zip": best["zip"], "value": value, "place": best["city"]}


def county_counts(records: list, names: dict) -> list:
    """[{fips, name, zips}] by primary county, most ZIPs first."""
    counts = Counter(r["county"] for r in records if r["county"])
    return [{"fips": f, "name": names.get(f), "zips": n} for f, n in counts.most_common()]


def area_facts(records: list, names: dict) -> dict:
    """Shared facts for a state or a city."""
    zips = sorted(r["zip"] for r in records)
    pops = [r["pop"] for r in records if r["type"] == "area" and r["pop"] is not None]
    return {
        "zips": len(records),
        "area_zips": sum(1 for r in records if r["type"] == "area"),
        "po_zips": sum(1 for r in records if r["type"] == "po"),
        "zip_range": [zips[0], zips[-1]] if zips else None,
        "counties": county_counts(records, names),
        "largest_land": top_by(records, "land_sqmi"),
        "most_people": top_by(records, "pop"),
        "zcta_population_sum": int(sum(pops)) if pops else None,
        "zcta_population_missing": sum(1 for r in records if r["type"] == "area" and r["pop"] is None),
        "zip_list": zips,
    }


def state_page(code: str, records: list, names: dict, state_names: dict) -> dict:
    """Facts for /zip-codes/{st}/ incl. all place names with their ZIP counts."""
    cities = Counter(r["city"] for r in records if r["city"])
    return {
        "code": code,
        "name": state_names[code.upper()]["name"],
        **area_facts(records, names),
        "cities": [{"name": c, "zips": n} for c, n in cities.most_common()],
    }


def city_members(slug: str, name: str, records: list) -> tuple[list, str, list | None]:
    """(member records, rule text, county filter list or None) for one launch city."""
    counties = CITY_COUNTY_RULES.get(slug)
    if counties:
        members = [r for r in records if r["county"] in counties]
        groups = [{"fips": f, "label": label, "zips": sum(1 for r in members if r["county"] == f)}
                  for f, label in counties.items()]  # fmt: skip
        return members, COUNTY_RULE, groups
    return [r for r in records if r["city"] == name], PLACE_NAME_RULE, None


def nearest_zip(center: dict, records: list) -> dict:
    """Area ZIP whose Census point is closest to the city center (to check it is downtown).
    PO Box ZIPs are skipped: GeoNames often places them exactly on the city point."""
    records = [r for r in records if r["type"] == "area"] or records
    best = min(records, key=lambda r: miles_between(center["lat"], center["lng"], r["lat"], r["lng"]))
    miles = miles_between(center["lat"], center["lng"], best["lat"], best["lng"])
    return {"zip": best["zip"], "type": best["type"], "place": best["city"], "miles": round(miles, 2)}


def city_center(code: str, slug: str, name: str, centers: dict) -> dict | None:
    """Manual override if set (CITY_CENTER_OVERRIDES), else the GeoNames cities15000 point."""
    if override := CITY_CENTER_OVERRIDES.get(slug):
        return {"lat": override["lat"], "lng": override["lng"], "source": "manual override"}
    geo = centers.get((code.upper(), name))
    return {"lat": geo["lat"], "lng": geo["lng"], "source": f"GeoNames {geo['geonameid']}"} if geo else None


def city_page(city: tuple, records: list, names: dict, centers: dict) -> dict:
    """Facts for /zip-codes/{st}/{city}/; noindex when there are too few ZIPs."""
    code, slug, name = city
    members, rule, boroughs = city_members(slug, name, records)
    center = city_center(code, slug, name, centers)
    return {
        "state": code,
        "slug": slug,
        "name": name,
        "rule": rule,
        "boroughs": boroughs,
        "center": center,
        "nearest_zip_to_center": nearest_zip(center, members) if center and members else None,
        "noindex": len(members) < MIN_CITY_ZIPS,
        **area_facts(members, names),
    }


def main() -> None:
    print("Writing location page facts to frontend/data/pages")
    records = read_json(RAW / "zips_merged.json")["records"]
    names, state_names = load_county_names(), load_states()
    by_state = {}
    for rec in records:
        by_state.setdefault(rec["state"].lower(), []).append(rec)
    for code in LAUNCH_STATES:
        write_json(OUT_DIR / f"{code}.json", state_page(code, by_state[code], names, state_names), False)
    centers = load_city_centers()
    for city in LAUNCH_CITIES:
        code, slug, name = city
        page = city_page(city, by_state[code], names, centers)
        write_json(OUT_DIR / f"{code}-{slug}.json", page, False)
        near, center = page["nearest_zip_to_center"] or {}, page["center"] or {}
        flag = "  NOINDEX" if page["noindex"] else ""
        print(f"  {name}, {code.upper()}: {page['zips']} ZIPs | center {center.get('lat')}, "
              f"{center.get('lng')} | nearest {near.get('zip')} {near.get('place')} "
              f"({near.get('type')}, {near.get('miles')} mi){flag}")


if __name__ == "__main__":
    main()
