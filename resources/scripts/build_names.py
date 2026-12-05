"""Write the name search index: frontend/public/data/{country}/names/{letter}.json.

Lets the ZIP map find a city or county typed without a state ("Pasadena", "Fort Bend")
by loading one small file (names that start with that letter) instead of every state.
Each name points to the states that have it, most people first:

  {"v": 1, "places": {"pasadena": ["ca", "tx", "md"]}, "counties": {"fort bend": ["tx"]}}

Names are compared like the website does (frontend/lib/us/zip-input.ts normalizeName):
lowercase, no accents, no dots or apostrophes, single spaces. County keys drop the type
ending ("Harris County" -> "harris"). Place = GeoNames place name; county = primary county.
"""

import re
import shutil
import unicodedata
from collections import defaultdict

from common import load_merged, write_json
from config import COUNTY_SUFFIXES, PUBLIC_DATA
from load_sources import load_county_names

FORMAT_VERSION = 1
OUT_DIR = PUBLIC_DATA / "names"
OTHER_FILE = "_"  # names that do not start with a-z


def normalize_name(name: str) -> str:
    """Same rule as normalizeName in frontend/lib/us/zip-input.ts."""
    text = unicodedata.normalize("NFD", name)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn").lower()
    text = re.sub(r"[.'’]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def county_key(name: str) -> str:
    """'Fort Bend County' -> 'fort bend' (Virginia's '... city' keeps 'city')."""
    for suffix in COUNTY_SUFFIXES:
        if name.endswith(suffix) and len(name) > len(suffix):
            name = name[: -len(suffix)]
            break
    return normalize_name(name)


def file_letter(key: str) -> str:
    return key[0] if "a" <= key[:1] <= "z" else OTHER_FILE


def ranked(weights: dict[str, dict[str, int]]) -> dict[str, list[str]]:
    """name -> state codes, most people first (ties by code)."""
    return {name: sorted(states, key=lambda s: (-states[s], s)) for name, states in sorted(weights.items())}


def main() -> None:
    print("Building the name search index (city and county -> states)")
    names = load_county_names()
    places: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    counties: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for rec in load_merged()["records"]:
        state, people = rec["state"].lower(), rec["pop"] or 0
        places[normalize_name(rec["city"])][state] += people
        if rec["county"] in names:
            counties[county_key(names[rec["county"]])][state] += people
    files: dict[str, dict] = defaultdict(lambda: {"v": FORMAT_VERSION, "places": {}, "counties": {}})
    for kind, weights in (("places", places), ("counties", counties)):
        for key, states in ranked(weights).items():
            files[file_letter(key)][kind][key] = states
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    for letter, doc in sorted(files.items()):
        write_json(OUT_DIR / f"{letter}.json", doc)
    print(f"  {len(places)} place names, {len(counties)} county names, {len(files)} files")


if __name__ == "__main__":
    main()
