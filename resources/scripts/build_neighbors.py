"""Write neighbor ZIPs: frontend/public/data/{country}/neighbors/{st}.json.

Two area ZIPs are neighbors when their 2020 ZCTA shapes share a border (a stretch of
boundary, not just one corner point). mapshaper turns the whole Census 1:500k file into
one TopoJSON topology, where a shared border is one arc used by both shapes; so every
arc used by two ZIPs is one neighbor pair. No simplification, so nothing is lost or added.
Shapes clipped at the shoreline do not touch across water (a river or bay is not a border).

File: {"v": 1, "state": "tx", "zips": {"77002": ["77003", ...]}} for the area ZIPs of the
state (USPS state, as in shapes/). Neighbors may be in another state. A ZIP without a
shared border (island) is left out.
"""

import shutil
import subprocess
from collections import defaultdict

from build_shapes import JOIN_CSV, write_join_table
from common import read_json, write_json
from config import MAPSHAPER_JS, PUBLIC_DATA, RAW, SHAPEFILE

FORMAT_VERSION = 1
TOPOLOGY_FILE = RAW / "zcta_topology.json"  # intermediate, git-ignored
OUT_DIR = PUBLIC_DATA / "neighbors"


def write_topology() -> None:
    """National ZCTA topology (one layer, property z = ZIP, st = state) via mapshaper."""
    if not MAPSHAPER_JS.exists():
        raise SystemExit("mapshaper is not installed: run `npm ci --ignore-scripts` in resources/scripts")
    node = shutil.which("node") or "node"
    command = [
        node, "--max-old-space-size=6000", str(MAPSHAPER_JS),
        "-i", str(SHAPEFILE),
        "-rename-fields", "z=ZCTA5CE20",
        "-filter-fields", "z",
        "-join", str(JOIN_CSV), "keys=z,z", "string-fields=z",
        "-filter", "st != null",
        "-o", str(TOPOLOGY_FILE), "format=topojson", "quantization=1000000",
    ]  # fmt: skip
    subprocess.run(command, check=True)


def arc_ids(arcs) -> list[int]:
    """All arc indexes of a Polygon / MultiPolygon (nested lists; ~i means arc i reversed)."""
    if isinstance(arcs, int):
        return [arcs if arcs >= 0 else ~arcs]
    return [i for part in arcs for i in arc_ids(part)]


def neighbor_pairs(topology: dict) -> tuple[dict[str, set[str]], dict[str, str]]:
    """ZIP -> neighbor ZIPs (shared arc), and ZIP -> lowercase state code."""
    layer = next(iter(topology["objects"].values()))
    users: dict[int, set[str]] = defaultdict(set)
    state_of: dict[str, str] = {}
    for geometry in layer["geometries"]:
        props = geometry.get("properties") or {}
        zip_code = props["z"]
        state_of[zip_code] = props["st"]
        for arc in arc_ids(geometry.get("arcs", [])):
            users[arc].add(zip_code)
    neighbors: dict[str, set[str]] = defaultdict(set)
    for zips in users.values():
        for a in zips:
            neighbors[a].update(z for z in zips if z != a)
    return neighbors, state_of


def main() -> None:
    print("Building neighbor ZIPs from shared ZCTA borders (mapshaper topology)")
    write_join_table()
    write_topology()
    neighbors, state_of = neighbor_pairs(read_json(TOPOLOGY_FILE))
    by_state: dict[str, dict[str, list[str]]] = defaultdict(dict)
    for zip_code in sorted(state_of):
        if neighbors.get(zip_code):
            by_state[state_of[zip_code]][zip_code] = sorted(neighbors[zip_code])
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    for code, zips in sorted(by_state.items()):
        write_json(OUT_DIR / f"{code}.json", {"v": FORMAT_VERSION, "state": code, "zips": zips})
    pairs = sum(len(n) for n in neighbors.values()) // 2
    alone = len(state_of) - sum(len(z) for z in by_state.values())
    print(f"  {len(state_of)} area ZIPs, {pairs} neighbor pairs, {alone} without a shared border, "
          f"{len(by_state)} state files")  # fmt: skip


if __name__ == "__main__":
    main()
