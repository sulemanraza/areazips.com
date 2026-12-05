"""Check the output (DATA.md rules) and print a spot-check table of 20 random ZIPs.

Checks: ZIPs are 5-digit strings, ACS counts/dollars are whole numbers, every area ZIP has a shape, every ZIP has a state,
every area ZIP also has a detailed shape,
HUD shares per ZIP sum to ~100%, file count is far below Cloudflare's 20,000 limit.
Spot-check: 20 ZIPs from different states, incl. 2 with a leading zero and 2 split ZIPs.
Exit code 1 if a check fails.
"""

import random
import sys

from common import ZIP_RE, load_merged, miles_between, read_json
from config import ACS_DECIMAL_FIELDS, ACS_FIELDS, MAX_PUBLIC_FILES, PUBLIC_DATA, SHARE_TOLERANCE
from load_sources import load_county_names, load_gazetteer, load_geonames

SAMPLE_SEED = 20261205  # fixed, so the spot-check list is repeatable


def shape_zips(folder: str = "shapes") -> set[str]:
    """All ZIPs that have a shape in public/data/{country}/{folder}/ (state overview or ZIP3 detail)."""
    zips = set()
    for path in (PUBLIC_DATA / folder).glob("[0-9a-z][0-9a-z]*.json"):
        if path.stem == "index":
            continue
        topo = read_json(path)
        for layer in topo["objects"].values():
            zips.update(g["properties"]["z"] for g in layer["geometries"])
    return zips


def uses_census_point(rec: dict) -> bool:
    """True if the record's point is exactly the Census gazetteer internal point."""
    gaz = load_gazetteer().get(rec["zip"])
    return bool(gaz) and (gaz["lat"], gaz["lng"]) == (rec["lat"], rec["lng"])


def not_whole_acs(rec: dict) -> bool:
    """True if an ACS count or dollar value is not an int (e.g. 16669.0 from an old acs_zcta.json)."""
    return any(rec[f] is not None and type(rec[f]) is not int for f in ACS_FIELDS if f not in ACS_DECIMAL_FIELDS)


def check_map_extras(records: list) -> list[str]:
    """Neighbor files (area ZIPs only, both ways, in the ZIP's own state file), state outlines, name index."""
    errors = []
    state_of = {r["zip"]: r["state"].lower() for r in records if r["type"] == "area"}
    neighbors = {}
    for path in (PUBLIC_DATA / "neighbors").glob("*.json"):
        for zip_code, near in read_json(path)["zips"].items():
            if state_of.get(zip_code) != path.stem:
                errors.append(f"neighbors/{path.name}: {zip_code} is not an area ZIP of that state")
            neighbors[zip_code] = set(near)
    if bad := [z for z, near in neighbors.items() for n in near if z not in neighbors.get(n, set())]:
        errors.append(f"{len(bad)} neighbor pairs are one-way, e.g. {bad[:3]}")
    if bad := [n for near in neighbors.values() for n in near if n not in state_of]:
        errors.append(f"{len(bad)} neighbors are not area ZIPs, e.g. {bad[:3]}")
    outline = read_json(PUBLIC_DATA / "states-outline.json")
    outline_states = {g["properties"]["st"] for g in outline["objects"]["states"]["geometries"]}
    if missing := set(state_of.values()) - outline_states:
        errors.append(f"states-outline.json is missing {sorted(missing)}")
    places = {}
    for path in (PUBLIC_DATA / "names").glob("*.json"):
        places.update(read_json(path)["places"])
    if len(places) < len({r["city"].lower() for r in records}) * 0.9:
        errors.append(f"names/ has only {len(places)} place names")
    return errors


def run_checks(records: list) -> list[str]:
    """Return a list of failed checks (empty = all good)."""
    errors = []
    if bad := [r["zip"] for r in records if not ZIP_RE.match(r["zip"])]:
        errors.append(f"{len(bad)} ZIPs are not 5-digit strings")
    if bad := [r["zip"] for r in records if not_whole_acs(r)]:
        errors.append(f"{len(bad)} ZIPs have non-integer ACS counts/dollars - re-run fetch_acs.py")
    if bad := [r["zip"] for r in records if not r["state"]]:
        errors.append(f"{len(bad)} ZIPs have no state")
    area = {r["zip"] for r in records if r["type"] == "area"}
    for folder in ("shapes", "shapes-detail"):
        if missing := area - shape_zips(folder):
            errors.append(f"{len(missing)} area ZIPs have no shape in {folder}/, e.g. {sorted(missing)[:5]}")
    off = [r["zip"] for r in records if r["hud"] and abs(sum(t for _, t, _ in r["hud"]) - 1) > SHARE_TOLERANCE]
    if off:
        errors.append(f"{len(off)} ZIPs have HUD shares not summing to 100%")
    if bad := [r["zip"] for r in records if r["type"] == "area" and not uses_census_point(r)]:
        errors.append(f"{len(bad)} area ZIPs do not use the Census internal point")
    errors += check_map_extras(records)
    # All countries share one deploy, so count every file under public/data/.
    files = [p for p in PUBLIC_DATA.parent.rglob("*") if p.is_file()]
    if len(files) > MAX_PUBLIC_FILES:
        errors.append(f"{len(files)} files in public/data (limit {MAX_PUBLIC_FILES})")
    return errors


def pick_sample(records: list) -> list:
    """20 ZIPs, one per state, with 2 leading-zero ZIPs and 2 HUD-split ZIPs included."""
    rng = random.Random(SAMPLE_SEED)
    lead = rng.sample([r for r in records if r["zip"].startswith("0") and r["type"] == "area"], 2)
    lead_states = {r["state"] for r in lead}
    split = rng.sample([r for r in records if len(r["hud"]) >= 2 and r["state"] not in lead_states], 2)
    chosen, used = lead + split, {r["state"] for r in lead + split}
    for rec in rng.sample(records, len(records)):
        if len(chosen) == 20:
            break
        if rec["state"] not in used:
            chosen.append(rec)
            used.add(rec["state"])
    return chosen


def format_row(rec: dict, names: dict) -> str:
    """Markdown row: ZIP, type, city, county, state, population, land, HUD split."""
    hud = "; ".join(f"{names.get(c, c)} {t:.0%}" for c, t, _ in rec["hud"]) or "–"
    pop = "–" if rec["pop"] is None else f"{rec['pop']:,}"
    land = "–" if rec["land_sqmi"] is None else f"{rec['land_sqmi']}"
    cells = [rec["zip"], rec["type"], rec["city"], names.get(rec["county"], rec["county"]),
             rec["state"], pop, land, hud]  # fmt: skip
    return "| " + " | ".join(str(c) for c in cells) + " |"


def print_point_check(sample: list) -> None:
    """For the spot-check ZIPs: point used vs Census gazetteer point and GeoNames point."""
    geonames = load_geonames()
    print("\n| ZIP | Type | Point used (lat, lng) | = Census point? | GeoNames point | Moved (mi) |")
    print("|---|---|---|---|---|---|")
    for rec in sample:
        geo = geonames.get(rec["zip"])
        same = "yes" if uses_census_point(rec) else "–"
        moved = miles_between(rec["lat"], rec["lng"], geo["lat"], geo["lng"]) if geo else None
        geo_txt = f"{geo['lat']}, {geo['lng']}" if geo else "–"
        moved_txt = "–" if moved is None else f"{moved:.1f}"
        print(f"| {rec['zip']} | {rec['type']} | {rec['lat']}, {rec['lng']} | {same} | {geo_txt} | {moved_txt} |")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")  # Windows console: print "–" correctly
    records = load_merged()["records"]
    errors = run_checks(records)
    for error in errors:
        print(f"FAIL: {error}")
    if not errors:
        print(f"All checks passed for {len(records)} ZIPs")
    names = load_county_names()
    print("\n| ZIP | Type | City | County | State | Population (ACS) | Land sq mi | HUD address share |")
    print("|---|---|---|---|---|---|---|---|")
    sample = pick_sample(records)
    for rec in sample:
        print(format_row(rec, names))
    print_point_check(sample)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
