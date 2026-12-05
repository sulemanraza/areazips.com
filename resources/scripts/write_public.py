"""Write the browser data files to frontend/public/data/ (small, split by state).

- zips/{st}.json    all ZIPs of a state, column list + dictionary-encoded rows
- county/{st}.json  HUD address shares + Census land shares per ZIP
- states.json       state list with counts and bounding boxes
- zip3.json         3-digit ZIP prefix -> state codes (find the right chunk for any ZIP)
Format details: resources/docs/handoff/02-data-pipeline.md.
"""

from collections import defaultdict

from common import read_json, write_json
from config import PUBLIC_DATA, RAW, STATE_NOTES
from load_sources import load_county_names, load_states

FORMAT_VERSION = 1
ZIP_FIELDS = ["zip", "type", "place", "county", "lat", "lng", "land_sqmi",
              "pop", "pop_moe", "income", "income_moe", "age", "age_moe"]  # fmt: skip
TYPE_CODES = {"area": 0, "po": 1}
INT_FIELDS = {"pop", "pop_moe", "income", "income_moe"}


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


def as_int(value):
    """Counts and dollars as whole numbers (ACS publishes them as integers)."""
    return None if value is None else int(round(value))


def zip_row(rec: dict, places: Lookup, counties: Lookup) -> list:
    """One record as a compact row in ZIP_FIELDS order."""
    row = [rec["zip"], TYPE_CODES[rec["type"]], places.id(rec["city"]), counties.id(rec["county"]),
           rec["lat"], rec["lng"], rec["land_sqmi"]]  # fmt: skip
    for field in ZIP_FIELDS[7:]:
        row.append(as_int(rec[field]) if field in INT_FIELDS else rec[field])
    return row


def county_entry(rec: dict, counties: Lookup) -> list:
    """[[county id, HUD total share, HUD residential share]...], [[county id, land share]...]"""
    hud = [[counties.id(fips), tot, res] for fips, tot, res in rec["hud"]]
    land = [[counties.id(fips), share] for fips, share in rec["land_shares"]]
    return [hud, land]


def county_table(counties: Lookup, names: dict) -> list:
    """[[fips, name or null], ...] in id order."""
    return [[fips, names.get(fips)] for fips in counties.items]


def write_state(code: str, records: list, names: dict, versions: dict) -> dict:
    """Write zips/{st}.json and county/{st}.json for one state. Returns file sizes."""
    places, counties = Lookup(), Lookup()
    rows = [zip_row(r, places, counties) for r in records]
    shares = {r["zip"]: county_entry(r, counties) for r in records if r["hud"] or r["land_shares"]}
    zips_doc = {"v": FORMAT_VERSION, "state": code, "fields": ZIP_FIELDS, "places": places.items,
                "counties": county_table(counties, names), "rows": rows}  # fmt: skip
    county_doc = {"v": FORMAT_VERSION, "state": code, "hud": versions["hud"], "land": "2020",
                  "note": STATE_NOTES.get(code), "counties": county_table(counties, names),
                  "zips": shares}  # fmt: skip
    return {
        f"zips/{code}.json": write_json(PUBLIC_DATA / "zips" / f"{code}.json", zips_doc),
        f"county/{code}.json": write_json(PUBLIC_DATA / "county" / f"{code}.json", county_doc),
    }


def state_summary(code: str, name: str, records: list) -> dict:
    """Counts + bounding box [west, south, east, north] for states.json."""
    lngs, lats = [r["lng"] for r in records], [r["lat"] for r in records]
    return {
        "code": code,
        "name": name,
        "zips": len(records),
        "area": sum(1 for r in records if r["type"] == "area"),
        "po": sum(1 for r in records if r["type"] == "po"),
        "bbox": [min(lngs), min(lats), max(lngs), max(lats)],
    }


def main() -> dict:
    print("Writing frontend/public/data")
    merged = read_json(RAW / "zips_merged.json")
    states, names = load_states(), load_county_names()
    by_state = defaultdict(list)
    for rec in merged["records"]:
        by_state[rec["state"].lower()].append(rec)
    sizes, summaries, zip3 = {}, [], defaultdict(set)
    for code in sorted(by_state):
        records = by_state[code]
        sizes.update(write_state(code, records, names, {"hud": merged["hud_version"]}))
        summaries.append(state_summary(code, states[code.upper()]["name"], records))
        for rec in records:
            zip3[rec["zip"][:3]].add(code)
    sizes["states.json"] = write_json(PUBLIC_DATA / "states.json", {"v": FORMAT_VERSION, "states": summaries})
    zip3_doc = {"v": FORMAT_VERSION, "prefixes": {k: sorted(v) for k, v in sorted(zip3.items())}}
    sizes["zip3.json"] = write_json(PUBLIC_DATA / "zip3.json", zip3_doc)
    print(f"  {len(summaries)} states, {len(sizes)} files")
    return sizes


if __name__ == "__main__":
    main()
