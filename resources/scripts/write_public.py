"""Write the browser data files to frontend/public/data/{country}/ (small, split by state).

- zips/{st}.json    all ZIPs of a state, column list + dictionary-encoded rows
- county/{st}.json  HUD address shares + Census land shares per ZIP
- states.json       state list with counts and bounding boxes
- zip3.json         3-digit ZIP prefix -> state codes (find the right chunk for any ZIP)
Format details: resources/docs/handoff/02-data-pipeline.md.
"""

from collections import defaultdict

from common import load_merged, records_by_state, type_counts, write_json
from config import ACS_FIELDS, PUBLIC_DATA, ROOT, STATE_NOTES
from load_sources import load_county_names, load_states

FORMAT_VERSION = 1
BASE_FIELDS = ["zip", "type", "place", "county", "lat", "lng", "land_sqmi"]
ZIP_FIELDS = BASE_FIELDS + ACS_FIELDS
TYPE_CODES = {"area": 0, "po": 1}


class Lookup:
    """Assigns small integer ids to repeated strings (place names, county FIPS)."""

    def __init__(self):
        self.items: list = []
        self.index: dict = {}

    def id(self, value):
        if value is None:
            return None
        if value not in self.index:
            self.index[value] = len(self.items)
            self.items.append(value)
        return self.index[value]


def zip_row(rec: dict, places: Lookup, counties: Lookup) -> list:
    """One record as a compact row in ZIP_FIELDS order."""
    return [rec["zip"], TYPE_CODES[rec["type"]], places.id(rec["city"]), counties.id(rec["county"]),
            rec["lat"], rec["lng"], rec["land_sqmi"], *(rec[field] for field in ACS_FIELDS)]  # fmt: skip


def county_entry(rec: dict, counties: Lookup) -> list:
    """[[county id, HUD total share, HUD residential share]...], [[county id, land share]...]"""
    hud = [[counties.id(fips), tot, res] for fips, tot, res in rec["hud"]]
    land = [[counties.id(fips), share] for fips, share in rec["land_shares"]]
    return [hud, land]


def county_table(counties: Lookup, names: dict) -> list:
    """[[fips, name or null], ...] in id order."""
    return [[fips, names.get(fips)] for fips in counties.items]


def write_state(code: str, records: list, names: dict, hud_version: str) -> None:
    """Write zips/{st}.json and county/{st}.json for one state, each with its own county index."""
    places, primary = Lookup(), Lookup()
    rows = [zip_row(r, places, primary) for r in records]
    zips_doc = {"v": FORMAT_VERSION, "state": code, "fields": ZIP_FIELDS, "places": places.items,
                "counties": county_table(primary, names), "rows": rows}  # fmt: skip
    write_json(PUBLIC_DATA / "zips" / f"{code}.json", zips_doc)
    every = Lookup()
    shares = {r["zip"]: county_entry(r, every) for r in records if r["hud"] or r["land_shares"]}
    county_doc = {"v": FORMAT_VERSION, "state": code, "hud": hud_version, "land": "2020",
                  "note": STATE_NOTES.get(code), "counties": county_table(every, names),
                  "zips": shares}  # fmt: skip
    write_json(PUBLIC_DATA / "county" / f"{code}.json", county_doc)


def state_summary(code: str, name: str, records: list) -> dict:
    """Counts + bounding box [west, south, east, north] for states.json."""
    lngs, lats = [r["lng"] for r in records], [r["lat"] for r in records]
    types = type_counts(records)
    return {
        "code": code,
        "name": name,
        "zips": len(records),
        "area": types["area"],
        "po": types["po"],
        "bbox": [min(lngs), min(lats), max(lngs), max(lats)],
    }


def main() -> None:
    print(f"Writing {PUBLIC_DATA.relative_to(ROOT)}")
    merged = load_merged()
    states, names = load_states(), load_county_names()
    by_state = records_by_state(merged["records"])
    summaries, zip3 = [], defaultdict(set)
    for code in sorted(by_state):
        records = by_state[code]
        write_state(code, records, names, merged["hud_version"])
        summaries.append(state_summary(code, states[code.upper()]["name"], records))
        for rec in records:
            zip3[rec["zip"][:3]].add(code)
    write_json(PUBLIC_DATA / "states.json", {"v": FORMAT_VERSION, "states": summaries})
    zip3_doc = {"v": FORMAT_VERSION, "prefixes": {k: sorted(v) for k, v in sorted(zip3.items())}}
    write_json(PUBLIC_DATA / "zip3.json", zip3_doc)
    print(f"  {len(summaries)} states, {2 * len(summaries) + 2} files")


if __name__ == "__main__":
    main()
