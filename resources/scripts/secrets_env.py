"""Load API keys from .env.local without ever printing them.

dotenv_values() reads the file without copying the keys into os.environ, so child processes
(for example npx mapshaper in build_shapes.py) never receive them.
"""

import os

from dotenv import dotenv_values

from config import ENV_FILE


def _read(name: str) -> str:
    """Secret value or "": an already-set environment variable wins, else .env.local."""
    value = os.environ.get(name) or dotenv_values(ENV_FILE).get(name) or ""
    return value.strip()


def get_secret(name: str) -> str:
    """Return the secret value or raise a clear error. Never log the value."""
    if value := _read(name):
        return value
    raise SystemExit(f"{name} is not set in resources/scripts/.env.local")


def is_set(name: str) -> bool:
    """True if the secret has a non-empty value (the value itself is not returned)."""
    return bool(_read(name))
