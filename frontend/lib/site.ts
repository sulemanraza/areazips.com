/**
 * Site-wide settings in one place. Change values here, not in components.
 */

/** Absolute site URL, no trailing slash. */
export const SITE_URL = "https://areazips.com";
export const SITE_NAME = "AreaZips";
export const SITE_TAGLINE = "Explore ZIP Codes. Map Your Area.";
export const SITE_DESCRIPTION =
  "Free US ZIP code maps and tools: radius search, ZIP code map, distance, county lookup, and state and city ZIP lists with Excel export.";

/** Brand green, used for theme-color and the web manifest. */
export const THEME_COLOR = "#047857";
export const THEME_COLOR_DARK = "#090D16";

/** localStorage key for the light/dark choice (also used in public/theme-init.js). */
export const THEME_STORAGE_KEY = "az-theme";

/** Shared Open Graph image (1200×630, made in Step 5). */
export const OG_IMAGE_PATH = "/og-image.png";

/**
 * Search engines may index the site only after launch (Step 6).
 * While false, every page gets `noindex, nofollow`.
 */
export const INDEXING_ENABLED = false;

/**
 * Show ad slots only after AdSense approval, so visitors never see empty boxes.
 * Slots keep a fixed height when shown, so turning this on causes no layout shift.
 */
export const ADS_ENABLED = false;

export type NavLink = { href: string; label: string };

/** Main navigation (header). */
export const MAIN_NAV: readonly NavLink[] = [
  { href: "/", label: "Radius tool" },
  { href: "/zip-code-map/", label: "ZIP code map" },
  { href: "/zip-code-distance/", label: "Distance" },
  { href: "/county-by-zip-code/", label: "County by ZIP" },
  { href: "/zip-codes/", label: "ZIP codes by state" },
];

export const FOOTER_TOOLS: readonly NavLink[] = [
  { href: "/", label: "ZIP radius tool" },
  { href: "/zip-code-map/", label: "US ZIP code map" },
  { href: "/zip-code-distance/", label: "ZIP code distance" },
  { href: "/county-by-zip-code/", label: "County by ZIP code" },
];

export const FOOTER_SITE: readonly NavLink[] = [
  { href: "/about/", label: "About" },
  { href: "/data-sources/", label: "Data sources" },
  { href: "/contact/", label: "Contact" },
  { href: "/privacy/", label: "Privacy policy" },
  { href: "/terms/", label: "Terms of use" },
];
