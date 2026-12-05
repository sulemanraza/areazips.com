"""Check the output (DATA.md rules) and print a spot-check table of 20 random ZIPs.

Checks: ZIPs are 5-digit strings, every area ZIP has a shape, every ZIP has a state,
HUD shares per ZIP sum to ~100%, file count is far below Cloudflare's 20,000 limit.
Spot-check: 20 ZIPs from different states, incl. 2 with a leading zero and 2 split ZIPs.
Exit code 1 if a check fails.
"""

import json
import random
import sys

from common import ZIP_RE, miles_between, read_json
from config import AREA_POINT_SOURCE, PUBLIC_DATA, RAW
from load_sources import load_county_names, load_gazetteer, load_geonames

MAX_FILES = 2000  # DATA.md target (Cloudflare hard limit is 20,000 per deploy)
SHARE_TOLERANCE = 0.02
SAMPLE_SEED = 20261205  # fixed, so the spot-check list is repeatable


def shape_zips() -> set[str]:
    """All ZIPs that have a shape in public/data/shapes/."""
    zips = set()
    for path in (PUBLIC_DATA / "shapes").glob("*.json"):
        topo = json.loads(path.read_text(encoding="utf-8"))
        for layer in topo["objects"].values():
            zips.update(g["properties"]["z"] for g in layer["geometries"])
    return zips


def run_checks(records: list) -> list[str]:
    """Return a list of failed checks (empty = all good)."""
    errors = []
    if bad := [r["zip"] for r in records if not ZIP_RE.match(r["zip"])]:
        errors.append(f"{len(bad)} ZIPs are not 5-digit strings")
    if bad := [r["zip"] for r in records if not r["state"]]:
        errors.append(f"{len(bad)} ZIPs have no state")
    missing = {r["zip"] for r in records if r["type"] == "area"} - shape_zips()
    if missing:
        errors.append(f"{len(missing)} area ZIPs have no shape, e.g. {sorted(missing)[:5]}")
    off = [r["zip"] for r in records if r["hud"] and abs(sum(t for _, t, _ in r["hud"]) - 1) > SHARE_TOLERANCE]
    if off:
        errors.append(f"{len(off)} ZIPs have HUD shares not summing to 100%")
    if bad := [r["zip"] for r in records if r["type"] == "area" and r["point_src"] != AREA_POINT_SOURCE]:
        errors.append(f"{len(bad)} area ZIPs do not use the {AREA_POINT_SOURCE} point")
    files = [p for p in PUBLIC_DATA.rglob("*") if p.is_file()]
    if len(files) > MAX_FILES:
        errors.append(f"{len(files)} files in public/data (limit {MAX_FILES})")
    return errors


def pick_sample(records: list) -> list:
    """20 ZIPs, one per state, with 2 leading-zero ZIPs and 2 HUD-split ZIPs included."""
    rng = random.Random(SAMPLE_SEED)
    lead = rng.sample([r for r in records if r["zip"].startswith("0") and r["type"] == "area"], 2)
    split = rng.sample([r for r in records if len(r["hud"]) >= 2 and r["state"] not in {x["state"] for x in lead}], 2)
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
    pop = "–" if rec["pop"] is None else f"{int(rec['pop']):,}"
    land = "–" if rec["land_sqmi"] is None else f"{rec['land_sqmi']}"
    cells = [rec["zip"], rec["type"], rec["city"], names.get(rec["county"], rec["county"]),
             rec["state"], pop, land, hud]  # fmt: skip
    return "| " + " | ".join(str(c) for c in cells) + " |"


def print_point_check(sample: list) -> None:
    """For the spot-check ZIPs: point used vs Census gazetteer point and GeoNames point."""
    gazetteer, geonames = load_gazetteer(), load_geonames()
    print("\n| ZIP | Point used (lat, lng) | Source | = Census point? | GeoNames point | Moved (mi) |")
    print("|---|---|---|---|---|---|")
    for rec in sample:
        gaz, geo = gazetteer.get(rec["zip"]), geonames.get(rec["zip"])
        same = "yes" if gaz and (gaz["lat"], gaz["lng"]) == (rec["lat"], rec["lng"]) else "–"
        moved = miles_between(rec["lat"], rec["lng"], geo["lat"], geo["lng"]) if geo else None
        geo_txt = f"{geo['lat']}, {geo['lng']}" if geo else "–"
        moved_txt = "–" if moved is None else f"{moved:.1f}"
        print(f"| {rec['zip']} | {rec['lat']}, {rec['lng']} | {rec['point_src']} | {same} | {geo_txt} | {moved_txt} |")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")  # Windows console: print "–" correctly
    records = read_json(RAW / "zips_merged.json")["records"]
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
