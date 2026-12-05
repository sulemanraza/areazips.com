"""Write ZCTA boundaries in two levels of detail (TopoJSON):

- frontend/public/data/shapes/{st}.json: simplified, one file per state (overview maps).
- frontend/public/data/shapes-detail/{zip3}.json: full 1:500k detail, one file per 3-digit
  ZIP prefix, plus index.json (prefix -> [west, south, east, north, gzip KB]) so the browser loads
  only the files in view (zoomed-in street map, ZIP map page).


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
import gzip
import json

from config import (
    DETAIL_QUANTIZATION,
    DETAIL_SIMPLIFY_PERCENT,
    MAPSHAPER_JS,
    PUBLIC_DATA,
    RAW,
    SHAPEFILE,
    SIMPLIFY_PERCENT,
    TOPO_QUANTIZATION,
)

JOIN_CSV = RAW / "zcta_state.csv"
OUT_DIR = PUBLIC_DATA / "shapes"
DETAIL_DIR = PUBLIC_DATA / "shapes-detail"
COORD_DECIMALS_INDEX = 4


def write_join_table() -> int:
    """CSV of area ZIP -> lowercase state code, for mapshaper -join."""
    records = load_merged()["records"]
    rows = [(r["zip"], r["state"].lower()) for r in records if r["type"] == "area"]
    with open(JOIN_CSV, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["z", "st"])
        writer.writerows(rows)
    return len(rows)


def mapshaper_command(detail: bool = False) -> list[str]:
    """mapshaper steps: keep ZIP field, attach state, simplify, split, write TopoJSON.

    The whole country is simplified in one pass in both levels, so neighbors share
    the same border points (no gaps), also across files.
    """
    if not MAPSHAPER_JS.exists():
        raise SystemExit("mapshaper is not installed: run `npm ci --ignore-scripts` in resources/scripts")
    node = shutil.which("node") or "node"
    percent = DETAIL_SIMPLIFY_PERCENT if detail else SIMPLIFY_PERCENT
    simplify = [] if percent == "100%" else ["-simplify", percent, "keep-shapes"]
    split = ["-each", "g=z.slice(0,3)", "-split", "g"] if detail else ["-split", "st"]
    quantization = DETAIL_QUANTIZATION if detail else TOPO_QUANTIZATION
    out = DETAIL_DIR if detail else OUT_DIR
    return [
        node, "--max-old-space-size=6000", str(MAPSHAPER_JS),
        "-i", str(SHAPEFILE),
        "-rename-fields", "z=ZCTA5CE20",
        "-filter-fields", "z",
        "-join", str(JOIN_CSV), "keys=z,z", "string-fields=z",
        "-filter", "st != null",
        *simplify,
        *split,
        "-filter-fields", "z",
        "-o", f"{out}/", "format=topojson", f"quantization={quantization}", "singles",
    ]  # fmt: skip


def topo_bbox(path) -> list[float]:
    """[west, south, east, north] of a quantized TopoJSON file (decodes the delta arcs)."""
    topo = json.loads(path.read_text(encoding="utf-8"))
    (kx, ky), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    xs, ys = [], []
    for arc in topo["arcs"]:
        x = y = 0
        for dx, dy in arc:
            x, y = x + dx, y + dy
            xs.append(x * kx + tx)
            ys.append(y * ky + ty)
    d = COORD_DECIMALS_INDEX
    return [round(min(xs), d), round(min(ys), d), round(max(xs), d), round(max(ys), d)]


def gzip_kb(path) -> float:
    """Size of the file as the browser downloads it (gzip), in KB with 1 decimal."""
    return round(len(gzip.compress(path.read_bytes(), 9)) / 1024, 1)


def write_detail_index() -> int:
    """index.json: ZIP3 prefix -> [west, south, east, north, gzip KB], so the browser
    loads only the files in view and can keep one view under a size budget."""
    files = sorted(DETAIL_DIR.glob("[0-9][0-9][0-9].json"))
    index = {p.stem: [*topo_bbox(p), gzip_kb(p)] for p in files}
    (DETAIL_DIR / "index.json").write_text(
        json.dumps({"v": 1, "prefixes": index}, separators=(",", ":")), encoding="utf-8"
    )
    return len(index)


def build_level(detail: bool) -> None:
    """Rebuild one level's folder from scratch."""
    out = DETAIL_DIR if detail else OUT_DIR
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    subprocess.run(mapshaper_command(detail), check=True)


def main() -> None:
    print("Building shape files with mapshaper (state overview + ZIP3 detail)")
    count = write_join_table()
    build_level(detail=False)
    build_level(detail=True)
    prefixes = write_detail_index()
    files = sorted(OUT_DIR.glob("*.json"))
    print(f"  {count} ZCTAs -> {len(files)} state files, {prefixes} ZIP3 detail files")


if __name__ == "__main__":
    main()
