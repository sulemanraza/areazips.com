"""Step 2: ACS 5-year estimates per ZCTA from api.census.gov (needs CENSUS_API_KEY).

Writes raw/acs_zcta.json: {zcta: {pop, pop_moe, income, income_moe, age, age_moe}}.
Census "special values" (negative codes such as -666666666 = not available) become null.
"""

import requests

from common import RAW, clean_zip, record_download, write_json
from config import ACS_URL, ACS_VARIABLES, ACS_YEAR, CENSUS_KEY_NAME
from secrets_env import get_secret

GEOGRAPHY = "zip code tabulation area:*"
TIMEOUT_SECONDS = 300
OUT_FILE = RAW / "acs_zcta.json"


def census_number(text: str | None) -> float | None:
    """Census API value -> number, or None for blanks and negative special codes."""
    if text in (None, ""):
        return None
    number = float(text)
    return None if number < 0 else number


def request_rows() -> list[list[str]]:
    """Ask the API for all ZCTAs. The key is sent as a parameter and never printed."""
    columns = [f"{code}{suffix}" for code in ACS_VARIABLES.values() for suffix in ("E", "M")]
    params = {"get": ",".join(columns), "for": GEOGRAPHY, "key": get_secret(CENSUS_KEY_NAME)}
    response = requests.get(ACS_URL, params=params, timeout=TIMEOUT_SECONDS)
    if response.status_code != 200:
        # Do not echo the URL: it contains the key.
        raise SystemExit(f"Census API error {response.status_code}: {response.text[:200]}")
    return response.json()


def parse(rows: list[list[str]]) -> dict[str, dict]:
    """Turn the API table into {zcta: values}."""
    header, *body = rows
    index = {name: i for i, name in enumerate(header)}
    result = {}
    for row in body:
        zcta = clean_zip(row[index["zip code tabulation area"]])
        if not zcta:
            continue
        values = {}
        for field, code in ACS_VARIABLES.items():
            values[field] = census_number(row[index[f"{code}E"]])
            values[f"{field}_moe"] = census_number(row[index[f"{code}M"]])
        result[zcta] = values
    return result


def main() -> None:
    print(f"Fetching ACS 5-year {ACS_YEAR} for all ZCTAs")
    data = parse(request_rows())
    write_json(OUT_FILE, data)
    record_download(
        "acs",
        ACS_URL,
        OUT_FILE,
        version=f"ACS 5-year {ACS_YEAR - 4}-{ACS_YEAR}",
        variables=ACS_VARIABLES,
    )
    print(f"  {len(data)} ZCTAs")


if __name__ == "__main__":
    main()
