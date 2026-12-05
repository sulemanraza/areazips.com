"""Step 1 of the pipeline: download the public (no key) source files into raw/."""

import zipfile

from common import download
from config import PUBLIC_SOURCES, RAW


def unzip(name: str, folder: str) -> None:
    """Extract a downloaded zip into raw/<folder>/ (once)."""
    target = RAW / folder
    if target.exists():
        return
    with zipfile.ZipFile(RAW / name) as archive:
        archive.extractall(target)


def main() -> None:
    print("Downloading public sources")
    for key, (url, filename, folder) in PUBLIC_SOURCES.items():
        download(key, url, filename)
        if folder:
            unzip(filename, folder)


if __name__ == "__main__":
    main()
