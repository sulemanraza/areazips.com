"""Load API keys from .env.local without ever printing them."""

import os

from dotenv import load_dotenv

from config import ENV_FILE


def get_secret(name: str) -> str:
    """Return the secret value or raise a clear error. Never log the value."""
    load_dotenv(ENV_FILE)
    value = os.getenv(name, "").strip()
    if not value:
        raise SystemExit(f"{name} is not set in resources/scripts/.env.local")
    return value


def is_set(name: str) -> bool:
    """True if the secret has a non-empty value (the value itself is not returned)."""
    load_dotenv(ENV_FILE)
    return bool(os.getenv(name, "").strip())
