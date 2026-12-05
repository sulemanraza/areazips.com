"""Precompute facts for launch location pages: frontend/data/pages/{st}.json and {st}-{city}.json.

Only counts, ranges and maxima of real values – no estimates. The population total is the
sum of ZCTA population estimates (ACS) and must be labelled that way on the page.
City membership = ZIPs whose GeoNames place name equals the city name (same state).
"""

from collections import Counter

from common import read_json, write_json
from config import BUILD_DATA, LAUNCH_CITIES, LAUNCH_STATES, MIN_CITY_ZIPS, RAW
from load_sources import load_county_names, load_states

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


def city_page(code: str, slug: str, name: str, records: list, names: dict) -> dict:
    """Facts for /zip-codes/{st}/{city}/; noindex when there are too few ZIPs."""
    members = [r for r in records if r["city"] == name]
    return {
        "state": code,
        "slug": slug,
        "name": name,
        "rule": "GeoNames place name equals the city name",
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
    for code, slug, name in LAUNCH_CITIES:
        page = city_page(code, slug, name, by_state[code], names)
        write_json(OUT_DIR / f"{code}-{slug}.json", page, False)
        flag = "  NOINDEX" if page["noindex"] else ""
        print(f"  {name}, {code.upper()}: {page['zips']} ZIPs{flag}")


if __name__ == "__main__":
    main()
