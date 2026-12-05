"""Write frontend/public/data/{country}/states-outline.json: US state outlines (TopoJSON).

The ZIP code map opens on this light file (all 50 states + DC, a few dozen KB) instead of
ZIP shapes; ZIP shapes load per state after a search or a state pick. Source: Census
cartographic boundary file of states at 1:20 million, simplified once more (shared borders
stay shared). Property "st" = lowercase state code; only the states in the ZIP data.
"""

import shutil
import subprocess

from config import (
    INCLUDED_STATES,
    MAPSHAPER_JS,
    OUTLINE_QUANTIZATION,
    OUTLINE_SIMPLIFY_PERCENT,
    PUBLIC_DATA,
    STATE_SHAPEFILE,
)
from build_shapes import gzip_kb

OUT_FILE = PUBLIC_DATA / "states-outline.json"


def main() -> None:
    print("Building US state outlines (mapshaper)")
    if not MAPSHAPER_JS.exists():
        raise SystemExit("mapshaper is not installed: run `npm ci --ignore-scripts` in resources/scripts")
    keep = ",".join(f"'{code}'" for code in sorted(INCLUDED_STATES))
    node = shutil.which("node") or "node"
    command = [
        node, str(MAPSHAPER_JS),
        "-i", str(STATE_SHAPEFILE),
        "-filter-fields", "STUSPS",
        "-filter", f"[{keep}].includes(STUSPS)",
        "-each", "st=STUSPS.toLowerCase()",
        "-filter-fields", "st",
        "-simplify", OUTLINE_SIMPLIFY_PERCENT, "keep-shapes",
        "-rename-layers", "states",
        "-o", str(OUT_FILE), "format=topojson", f"quantization={OUTLINE_QUANTIZATION}",
    ]  # fmt: skip
    subprocess.run(command, check=True)
    print(f"  {OUT_FILE.name}: {OUT_FILE.stat().st_size / 1024:.1f} KB, {gzip_kb(OUT_FILE)} KB gzip")


if __name__ == "__main__":
    main()
