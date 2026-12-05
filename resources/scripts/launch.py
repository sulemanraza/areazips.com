"""Launch states/cities from frontend/data/{country}/launch.json (shared with frontend/lib/us/locations.ts).

Read lazily, so scripts that do not need the list (downloads, check_env) never depend on it.
"""

from functools import cache

from common import read_json
from config import LAUNCH_FILE


@cache
def load_launch() -> dict:
    """{stateNames, states, cities} from launch.json, read once per run."""
    return read_json(LAUNCH_FILE)


def city_counties(city: dict) -> dict[str, str]:
    """County FIPS -> label when the city is matched by county (New York City), else {}."""
    return city.get("match", {}).get("counties") or {}
