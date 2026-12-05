"""Precompute facts for launch location pages: frontend/data/{country}/pages/{st}.json and {st}-{city}.json.

Only counts, ranges and maxima of real values – no estimates. The population total is the
sum of ZCTA population estimates (ACS) and must be labelled that way on the page.
Launch states/cities and their rules come from frontend/data/{country}/launch.json (launch.py):
city membership = GeoNames place name = city name (same state), unless the city has
match.counties (New York City = five borough counties). City center = GeoNames cities15000,
unless the city has a manual center.
"""

from collections import Counter

from common import load_merged, miles_between, records_by_state, type_counts, write_json
from config import BUILD_DATA, COUNTY_RULE, MANUAL_CENTER, MIN_CITY_ZIPS, PLACE_NAME_RULE, ROOT
from launch import city_counties, load_launch
from load_sources import load_city_centers, load_county_names, load_states

OUT_DIR = BUILD_DATA / "pages"


def top_by(records: list, field: str) -> dict | None:
    """ZIP with the largest value of `field` (ignores missing values)."""
    known = [r for r in records if r[field] is not None]
    if not known:
        return None
    best = max(known, key=lambda r: r[field])
    return {"zip": best["zip"], "value": best[field], "place": best["city"]}


def county_counts(records: list, names: dict) -> list:
    """[{fips, name, zips}] by primary county, most ZIPs first."""
    counts = Counter(r["county"] for r in records if r["county"])
    return [{"fips": f, "name": names.get(f), "zips": n} for f, n in counts.most_common()]


def area_facts(records: list, names: dict) -> dict:
    """Shared facts for a state or a city."""
    zips = sorted(r["zip"] for r in records)
    pops = [r["pop"] for r in records if r["type"] == "area" and r["pop"] is not None]
    types = type_counts(records)
    return {
        "zips": len(records),
        "area_zips": types["area"],
        "po_zips": types["po"],
        "zip_range": [zips[0], zips[-1]] if zips else None,
        "counties": county_counts(records, names),
        "largest_land": top_by(records, "land_sqmi"),
        "most_people": top_by(records, "pop"),
        "zcta_population_sum": sum(pops) if pops else None,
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


def city_members(city: dict, records: list) -> tuple[list, str, list | None]:
    """(member records, rule text, county groups for the page filter or None) for one city."""
    counties = city_counties(city)
    if not counties:
        return [r for r in records if r["city"] == city["name"]], PLACE_NAME_RULE, None
    members = [r for r in records if r["county"] in counties]
    per_county = Counter(r["county"] for r in members)
    groups = [{"fips": f, "label": label, "zips": per_county[f]} for f, label in counties.items()]
    return members, COUNTY_RULE, groups


def nearest_zip(center: dict, records: list) -> dict | None:
    """Area ZIP whose Census point is closest to the city center (to check it is downtown).
    PO Box ZIPs are skipped: GeoNames often places them exactly on the city point, so a city
    with only PO Box ZIPs gets None (main() prints a warning)."""
    distances = [(miles_between(center["lat"], center["lng"], r["lat"], r["lng"]), r)
                 for r in records if r["type"] == "area"]  # fmt: skip
    if not distances:
        return None
    miles, best = min(distances, key=lambda d: d[0])
    return {"zip": best["zip"], "type": best["type"], "place": best["city"], "miles": round(miles, 2)}


def city_center(city: dict, centers: dict) -> dict | None:
    """Manual center if set in launch.json, else the GeoNames cities15000 point."""
    if manual := city.get("center"):
        return {"lat": manual["lat"], "lng": manual["lng"], "source": MANUAL_CENTER}
    geo = centers.get((city["state"].upper(), city["name"]))
    return {"lat": geo["lat"], "lng": geo["lng"], "source": f"GeoNames {geo['geonameid']}"} if geo else None


def city_page(city: dict, records: list, names: dict, centers: dict) -> dict:
    """Facts for /zip-codes/{st}/{city}/; noindex when there are too few ZIPs."""
    members, rule, county_groups = city_members(city, records)
    center = city_center(city, centers)
    return {
        "state": city["state"],
        "slug": city["slug"],
        "name": city["name"],
        "rule": rule,
        "county_groups": county_groups,
        "center": center,
        "nearest_zip_to_center": nearest_zip(center, members) if center else None,
        "noindex": len(members) < MIN_CITY_ZIPS,
        **area_facts(members, names),
    }


def main() -> None:
    print(f"Writing location page facts to {OUT_DIR.relative_to(ROOT)}")
    by_state = records_by_state(load_merged()["records"])
    names, state_names = load_county_names(), load_states()
    launch = load_launch()
    for code in launch["states"]:
        write_json(OUT_DIR / f"{code}.json", state_page(code, by_state[code], names, state_names), False)
    centers = load_city_centers()
    for city in launch["cities"]:
        code, name = city["state"], city["name"]
        page = city_page(city, by_state[code], names, centers)
        write_json(OUT_DIR / f"{code}-{city['slug']}.json", page, False)
        near, center = page["nearest_zip_to_center"] or {}, page["center"] or {}
        flag = "  NOINDEX" if page["noindex"] else ""
        if center and not near:
            flag += "  WARNING: no area ZIP, no nearest ZIP to center"
        print(f"  {name}, {code.upper()}: {page['zips']} ZIPs | center {center.get('lat')}, "
              f"{center.get('lng')} | nearest {near.get('zip')} {near.get('place')} "
              f"({near.get('type')}, {near.get('miles')} mi){flag}")


if __name__ == "__main__":
    main()
