"""Print True/False for each secret in .env.local. Never prints values or lengths.

Run: .venv/Scripts/python check_env.py   (Windows)   or   .venv/bin/python check_env.py
"""

from config import CENSUS_KEY_NAME, HUD_TOKEN_NAME
from secrets_env import is_set

if __name__ == "__main__":
    for name in (CENSUS_KEY_NAME, HUD_TOKEN_NAME):
        print(f"{name}: {is_set(name)}")
