"""Load API keys from .env.local without ever printing them."""

import os

from dotenv import load_dotenv

from config import ENV_FILE


def _read(name: str) -> str:
    """Secret value or "" (load_dotenv does not override variables that are already set)."""
    load_dotenv(ENV_FILE)
    return os.getenv(name, "").strip()


def get_secret(name: str) -> str:
    """Return the secret value or raise a clear error. Never log the value."""
    if value := _read(name):
        return value
    raise SystemExit(f"{name} is not set in resources/scripts/.env.local")


def is_set(name: str) -> bool:
    """True if the secret has a non-empty value (the value itself is not returned)."""
    return bool(_read(name))
