"""Step 3: HUD-USPS ZIP -> county crosswalk, latest quarter (needs HUD_API_TOKEN).

HUD blocks some non-US networks with 403: then run this script with a US VPN.
Writes raw/hud_zip_county.json: {"year", "quarter", "rows": [{zip, county, tot, res, city, state}]}.
"""

import requests

from common import clean_zip, num_or_none, record_download, write_json
from config import HUD_TIMEOUT, HUD_TOKEN_NAME, HUD_URL, HUD_ZIP_COUNTY_TYPE, RAW, SHARE_DECIMALS
from secrets_env import get_secret

OUT_FILE = RAW / "hud_zip_county.json"


def request_crosswalk() -> dict:
    """Download all ZIP->county rows. The token goes in a header and is never printed."""
    headers = {"Authorization": f"Bearer {get_secret(HUD_TOKEN_NAME)}"}
    params = {"type": HUD_ZIP_COUNTY_TYPE, "query": "All"}
    try:
        response = requests.get(HUD_URL, params=params, headers=headers, timeout=HUD_TIMEOUT)
    except requests.RequestException as error:
        # Short message only: a traceback could show request details.
        raise SystemExit(f"HUD API request failed ({type(error).__name__}). Check the network / US VPN.") from None
    if response.status_code == 403:
        raise SystemExit("HUD API 403: blocked network. Turn on a US VPN and run again.")
    if response.status_code != 200:
        raise SystemExit(f"HUD API error {response.status_code}: {response.text[:200]}")
    return response.json()["data"]


def parse_row(row: dict) -> dict | None:
    """Keep the fields we use; ZIP stays a 5-digit string, county a 5-digit FIPS string."""
    zip_code = clean_zip(row.get("zip", ""))
    county = str(row.get("geoid", "")).strip()
    if not zip_code or len(county) != 5:
        return None
    return {
        "zip": zip_code,
        "county": county,
        "tot": num_or_none(row.get("tot_ratio"), SHARE_DECIMALS),
        "res": num_or_none(row.get("res_ratio"), SHARE_DECIMALS),
        "city": (row.get("city") or "").strip(),
        "state": (row.get("state") or "").strip(),
    }


def main() -> None:
    print("Fetching HUD-USPS ZIP-county crosswalk (latest quarter)")
    data = request_crosswalk()
    rows = [parsed for row in data["results"] if (parsed := parse_row(row))]
    out = {"year": data.get("year"), "quarter": data.get("quarter"), "rows": rows}
    write_json(OUT_FILE, out)
    version = f"{out['year']} Q{out['quarter']}"
    record_download("hud", HUD_URL, version=version)
    print(f"  {version}: {len(rows)} ZIP-county rows")


if __name__ == "__main__":
    main()
