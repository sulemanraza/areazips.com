"""Run the whole pipeline in order. Use --skip-api to reuse the saved ACS/HUD downloads.

HUD may need a US VPN (403 from some countries). Census needs CENSUS_API_KEY.
"""

import sys

import build_names
import build_neighbors
import build_outline
import build_pages
import build_shapes
import download_public
import fetch_acs
import fetch_hud
import merge_zips
import validate
import write_public
import write_sources


def main() -> None:
    download_public.main()
    if "--skip-api" not in sys.argv:
        fetch_acs.main()
        fetch_hud.main()
    merge_zips.main()
    write_public.main()
    build_shapes.main()
    build_neighbors.main()
    build_outline.main()
    build_names.main()
    build_pages.main()
    write_sources.main()
    validate.main()


if __name__ == "__main__":
    main()
