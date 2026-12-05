/**
 * Country settings and local terms in one place.
 *
 * AreaZips covers the US today, at the site root. Other countries may come later as
 * subfolders (/uk/, /ca/), so country-specific values (code, locale, URL prefix, data
 * folder, default unit) and local words ("ZIP code", "state", "county") live here,
 * not spread through components. Do not add /us/ or i18n routing now.
 */

import type { Unit } from "@/lib/search/geo";

export type CountryConfig = {
  /** ISO 3166-1 alpha-2 code, same as COUNTRY in resources/scripts/config.py. */
  code: string;
  name: string;
  /** Number formatting (thousands separators). */
  locale: string;
  /** URL prefix of this country's pages, no trailing slash. "" = site root (US). */
  pathPrefix: string;
  /** Data folder name: public/data/{dataDir}/ (browser) and data/{dataDir}/ (build). */
  dataDir: string;
  /** Distance unit a new search starts with. */
  defaultUnit: Unit;
};

const CODE = "US";

export const COUNTRY: CountryConfig = {
  code: CODE,
  name: "United States",
  locale: "en-US",
  pathPrefix: "",
  // Same rule as COUNTRY_DIR in resources/scripts/config.py: lowercase country code.
  dataDir: CODE.toLowerCase(),
  defaultUnit: "mi",
};

/** URL of the browser data folder, no trailing slash: "/data/us". */
export const DATA_URL_BASE = `/data/${COUNTRY.dataDir}`;
/** Browser data folder, relative to frontend/: "public/data/us". */
export const PUBLIC_DATA_DIR = `public${DATA_URL_BASE}`;
/** Build-time data folder (not shipped), relative to frontend/: "data/us". */
export const BUILD_DATA_DIR = `data/${COUNTRY.dataDir}`;

/** Local words for shared UI labels and export headers. */
export const LABELS = {
  /** Short column title for the postal code. */
  postalCodeShort: "ZIP",
  postalCode: "ZIP code",
  region: "State",
  /** Narrow desktop column title for the region. */
  regionShort: "St",
  subregion: "County",
  subregionCode: "County FIPS",
  place: "City",
  /** Shown when a point is outside this country's data. */
  outsideData: "This point is outside the US ZIP data.",
} as const;
