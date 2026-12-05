"""Shared helpers: downloads with a manifest, JSON read/write, ZIP cleaning, merged records."""

import json
import math
import re
from collections import Counter, defaultdict
from datetime import date
from functools import cache
from pathlib import Path

import requests

from config import DOWNLOAD_TIMEOUT, MAX_DOWNLOAD_BYTES, MERGED_FILE, RAW

MANIFEST = RAW / "manifest.json"  # what was downloaded, from where, when
CHUNK_BYTES = 1 << 20
ZIP_RE = re.compile(r"^\d{5}$")
EARTH_RADIUS_MILES = 3958.8


def read_json(path: Path):
    """Read a UTF-8 JSON file."""
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data, compact: bool = True) -> None:
    """Write JSON (compact for the website, indented for humans)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if compact:
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    else:
        text = json.dumps(data, ensure_ascii=False, indent=2)
    path.write_text(text + "\n", encoding="utf-8", newline="\n")


def record_download(key: str, url: str, **extra) -> None:
    """Remember source URL + date (+ version notes) for data/sources.json. Never store secrets."""
    manifest = read_json(MANIFEST) if MANIFEST.exists() else {}
    manifest[key] = {"url": url, "downloaded_at": date.today().isoformat(), **extra}
    write_json(MANIFEST, manifest, compact=False)


def download(key: str, url: str, filename: str, force: bool = False) -> Path:
    """Download a public file into raw/ once (skip if present unless force)."""
    target = RAW / filename
    if target.exists() and not force:
        print(f"  have {filename}")
        return target
    print(f"  downloading {url}")
    RAW.mkdir(parents=True, exist_ok=True)
    partial = target.with_name(target.name + ".part")  # never leave a half file under the real name
    size = 0
    with requests.get(url, stream=True, timeout=DOWNLOAD_TIMEOUT) as response:
        response.raise_for_status()
        with open(partial, "wb") as out:
            for chunk in response.iter_content(CHUNK_BYTES):
                size += len(chunk)
                if size > MAX_DOWNLOAD_BYTES:
                    out.close()
                    partial.unlink()
                    raise SystemExit(f"{filename} is larger than {MAX_DOWNLOAD_BYTES >> 20} MB – stopped")
                out.write(chunk)
    partial.replace(target)
    record_download(key, url)
    return target


def clean_zip(value: str) -> str | None:
    """Return a 5-digit ZIP string (leading zeros kept) or None. Never converts to int."""
    text = str(value).strip()
    if len(text) < 5 and text.isdigit():
        text = text.zfill(5)  # some sources drop leading zeros
    return text if ZIP_RE.match(text) else None


def miles_between(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Straight-line (great-circle) distance in miles (haversine)."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_MILES * math.asin(math.sqrt(h))


def num_or_none(value, decimals: int | None = None):
    """Parse a number; return None for blanks. Optionally round."""
    if value is None or str(value).strip() == "":
        return None
    number = float(value)
    return round(number, decimals) if decimals is not None else number


@cache
def load_merged() -> dict:
    """raw/zips_merged.json ({hud_version, records}), read once per run."""
    return read_json(MERGED_FILE)


def records_by_state(records: list) -> dict[str, list]:
    """Lowercase state code -> its records (input order kept)."""
    grouped = defaultdict(list)
    for rec in records:
        grouped[rec["state"].lower()].append(rec)
    return dict(grouped)


def type_counts(records: list) -> Counter:
    """Counter of record types ("area" / "po")."""
    return Counter(r["type"] for r in records)
