"""Write simplified ZCTA boundaries per state: frontend/public/data/shapes/{st}.json (TopoJSON).

Uses mapshaper (Node, via npx) on the Census 2020 ZCTA cartographic boundary file.
The whole country is simplified in one pass, so shared borders stay shared (no gaps),
then split into one file per state. Each shape has one property: "z" = ZIP (string).
A ZCTA that crosses a state line is stored once, in the ZIP's USPS state.
"""

import csv
import shutil
import subprocess

from common import read_json
from config import MAPSHAPER, PUBLIC_DATA, RAW, SIMPLIFY_PERCENT, TOPO_QUANTIZATION

SHAPEFILE = RAW / "zcta_shapes" / "cb_2020_us_zcta520_500k.shp"
JOIN_CSV = RAW / "zcta_state.csv"
OUT_DIR = PUBLIC_DATA / "shapes"


def write_join_table() -> int:
    """CSV of area ZIP -> lowercase state code, for mapshaper -join."""
    records = read_json(RAW / "zips_merged.json")["records"]
    rows = [(r["zip"], r["state"].lower()) for r in records if r["type"] == "area"]
    with open(JOIN_CSV, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["z", "st"])
        writer.writerows(rows)
    return len(rows)


def mapshaper_command() -> list[str]:
    """mapshaper steps: keep ZIP field, attach state, simplify, split, write TopoJSON."""
    npx = shutil.which("npx") or "npx"
    return [
        npx, "--yes", MAPSHAPER,
        "-i", str(SHAPEFILE),
        "-rename-fields", "z=ZCTA5CE20",
        "-filter-fields", "z",
        "-join", str(JOIN_CSV), "keys=z,z", "string-fields=z",
        "-filter", "st != null",
        "-simplify", SIMPLIFY_PERCENT, "keep-shapes",
        "-split", "st",
        "-filter-fields", "z",
        "-o", f"{OUT_DIR}/", "format=topojson", f"quantization={TOPO_QUANTIZATION}", "singles",
    ]  # fmt: skip


def main() -> None:
    print("Building state shape files with mapshaper")
    count = write_join_table()
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True)
    subprocess.run(mapshaper_command(), check=True)
    files = sorted(OUT_DIR.glob("*.json"))
    print(f"  {count} ZCTAs -> {len(files)} files")


if __name__ == "__main__":
    main()
