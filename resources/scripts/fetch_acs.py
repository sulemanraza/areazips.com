"""Step 2: ACS 5-year estimates per ZCTA from api.census.gov (needs CENSUS_API_KEY).

Writes raw/acs_zcta.json: {zcta: {pop, pop_moe, income, income_moe, age, age_moe}}.
Census "special values" (negative codes such as -666666666 = not available) become null.
Counts and dollars are stored as whole numbers (as ACS publishes them); median age keeps decimals.
"""

import requests

from common import clean_zip, record_download, write_json
from config import ACS_DECIMAL_FIELDS, ACS_TIMEOUT, ACS_URL, ACS_VARIABLES, ACS_YEAR, CENSUS_KEY_NAME, RAW
from secrets_env import get_secret

GEOGRAPHY = "zip code tabulation area:*"
OUT_FILE = RAW / "acs_zcta.json"


def census_number(text: str | None, whole: bool) -> int | float | None:
    """Census API value -> number, or None for blanks and negative special codes."""
    if text in (None, ""):
        return None
    number = float(text)
    if number < 0:
        return None
    return int(round(number)) if whole else number


def request_rows() -> list[list[str]]:
    """Ask the API for all ZCTAs. The key is sent as a parameter and never printed."""
    columns = [f"{code}{suffix}" for code in ACS_VARIABLES.values() for suffix in ("E", "M")]
    key = get_secret(CENSUS_KEY_NAME)
    params = {"get": ",".join(columns), "for": GEOGRAPHY, "key": key}
    try:
        response = requests.get(ACS_URL, params=params, timeout=ACS_TIMEOUT)
    except requests.RequestException as error:
        # requests puts the full URL (with ?key=...) in its message: show only the error type.
        # "from None" also hides the chained traceback that would contain the URL.
        raise SystemExit(f"Census API request failed ({type(error).__name__}). Check the network.") from None
    if response.status_code != 200:
        # Never echo the URL; mask the key in case the error page repeats it.
        body = response.text[:200].replace(key, "***")
        raise SystemExit(f"Census API error {response.status_code}: {body}")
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
            whole = field not in ACS_DECIMAL_FIELDS
            values[field] = census_number(row[index[f"{code}E"]], whole)
            values[f"{field}_moe"] = census_number(row[index[f"{code}M"]], whole)
        result[zcta] = values
    return result


def main() -> None:
    print(f"Fetching ACS 5-year {ACS_YEAR} for all ZCTAs")
    data = parse(request_rows())
    write_json(OUT_FILE, data)
    record_download("acs", ACS_URL, version=f"ACS 5-year {ACS_YEAR - 4}-{ACS_YEAR}")
    print(f"  {len(data)} ZCTAs")


if __name__ == "__main__":
    main()
