/**
 * Country settings and local terms in one place.
 *
 * AreaZips covers the US today, at the site root. Other countries may come later as
 * subfolders (/uk/, /ca/), so country-specific values (code, locale, URL prefix, data
 * folder, default unit) and local words ("ZIP code", "state", "county") live here,
 * not spread through components. Do not add /us/ or i18n routing now.
 */

import type { Unit } from "./geo";

export type CountryConfig = {
  /** ISO 3166-1 alpha-2 code, same as COUNTRY in resources/scripts/config.py. */
  code: string;
  name: string;
  /** Number formatting (thousands separators). */
  locale: string;
  /** URL prefix of this country's pages, no trailing slash. "" = site root (US). */
  pathPrefix: string;
  /** Folder of the browser data files (public/data/ for the US). */
  dataBase: string;
  /** Distance unit a new search starts with. */
  defaultUnit: Unit;
};

export const COUNTRY: CountryConfig = {
  code: "US",
  name: "United States",
  locale: "en-US",
  pathPrefix: "",
  dataBase: "/data",
  defaultUnit: "mi",
};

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
