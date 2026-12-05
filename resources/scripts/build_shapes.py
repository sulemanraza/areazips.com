"""Write simplified ZCTA boundaries per state: frontend/public/data/shapes/{st}.json (TopoJSON).

Uses mapshaper (Node; exact version in package.json + package-lock.json, install with `npm ci`)
on the Census 2020 ZCTA cartographic boundary file.
The whole country is simplified in one pass, so shared borders stay shared (no gaps),
then split into one file per state. Each shape has one property: "z" = ZIP (string).
A ZCTA that crosses a state line is stored once, in the ZIP's USPS state.
"""

import csv
import shutil
import subprocess

from common import load_merged
from config import MAPSHAPER_JS, PUBLIC_DATA, RAW, SHAPEFILE, SIMPLIFY_PERCENT, TOPO_QUANTIZATION

JOIN_CSV = RAW / "zcta_state.csv"
OUT_DIR = PUBLIC_DATA / "shapes"


def write_join_table() -> int:
    """CSV of area ZIP -> lowercase state code, for mapshaper -join."""
    records = load_merged()["records"]
    rows = [(r["zip"], r["state"].lower()) for r in records if r["type"] == "area"]
    with open(JOIN_CSV, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["z", "st"])
        writer.writerows(rows)
    return len(rows)


def mapshaper_command() -> list[str]:
    """mapshaper steps: keep ZIP field, attach state, simplify, split, write TopoJSON."""
    if not MAPSHAPER_JS.exists():
        raise SystemExit("mapshaper is not installed: run `npm ci --ignore-scripts` in resources/scripts")
    node = shutil.which("node") or "node"
    return [
        node, str(MAPSHAPER_JS),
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
