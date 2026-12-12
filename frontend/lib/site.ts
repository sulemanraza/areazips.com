/**
 * Site-wide settings in one place. Change values here, not in components.
 */

/** Absolute site URL, no trailing slash. */
export const SITE_URL = "https://areazips.com";
export const SITE_NAME = "AreaZips";
/** Other name people use for the site (Organization `alternateName`, SR 2026-12-10). */
export const SITE_ALT_NAME = "AreaZips.com";
export const SITE_TAGLINE = "Explore ZIP Codes. Map Your Area.";
export const SITE_DESCRIPTION =
  "Free US ZIP code maps and tools: radius search, ZIP code map, distance, county lookup, and state and city ZIP lists with Excel export.";

/** Brand green, used for theme-color and the web manifest. */
export const THEME_COLOR = "#047857";
export const THEME_COLOR_DARK = "#090D16";

/** localStorage key for the light/dark choice (also used in public/js/theme-init.js). */
export const THEME_STORAGE_KEY = "az-theme";

/** Search snippet limits (SEO-AUDIT.md): title ≤ 60, description 140–160 characters. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 140;
export const DESCRIPTION_MAX = 160;

/** Shared Open Graph image (1200×630, made in Step 5). */
export const OG_IMAGE_PATH = "/og-image.png";

/**
 * Search engines may index the site (on since launch, SR 2026-12-10).
 * false = every page gets `noindex, nofollow` (pre-launch mode).
 */
export const INDEXING_ENABLED = true;

/**
 * Show ad slots only after AdSense approval, so visitors never see empty boxes.
 * Slots keep a fixed height when shown, so turning this on causes no layout shift.
 */
export const ADS_ENABLED = false;

/** Contact mailbox (Cloudflare Email Routing; SR creates it before launch). */
export const CONTACT_EMAIL = "hello@areazips.com";
/** Founder credit on /about/ and in the Person schema (SR 2026-12-07). */
export const FOUNDER = {
  name: "Suleman Raza",
  role: "Founder and developer",
  url: "https://www.linkedin.com/in/sulemanraza/",
} as const;
/**
 * Official AreaZips profiles (all checked live, SR 2026-12-10). The footer icons
 * and the Organization `sameAs` both read this list. Personal profiles
 * (e.g. Product Hunt) do not belong here.
 */
export const SOCIAL_PROFILES = [
  {
    id: "linkedin",
    name: "LinkedIn",
    url: "https://www.linkedin.com/company/areazips/",
  },
  { id: "x", name: "X", url: "https://x.com/areazips" },
  {
    id: "facebook",
    name: "Facebook",
    url: "https://www.facebook.com/areazips",
  },
  { id: "youtube", name: "YouTube", url: "https://www.youtube.com/@areazips" },
  {
    id: "pinterest",
    name: "Pinterest",
    url: "https://www.pinterest.com/areazips/",
  },
  { id: "github", name: "GitHub", url: "https://github.com/areazips" },
] as const;
export type SocialId = (typeof SOCIAL_PROFILES)[number]["id"];
/**
 * Listings about AreaZips on other sites (SR 2026-12-12): in the Organization
 * `sameAs` only, not in the footer (they are not our own social profiles).
 */
export const SCHEMA_ONLY_PROFILES: readonly string[] = [
  "https://www.g2.com/products/areazips/reviews",
  "https://www.crunchbase.com/organization/areazips",
];
/** "Last updated" of the privacy policy and the terms (change it with the text). */
export const LEGAL_UPDATED = "2026-12-08";
/** Where the data controller is (privacy) and whose law applies (terms) – SR 2026-12-08. */
export const LEGAL_COUNTRY = "Spain";
/** Adjective for the governing law in the terms ("Spanish law"). */
export const LEGAL_LAW = "Spanish";
/** Data protection authority named in the privacy policy (Spain: AEPD). */
export const DPA = {
  name: "AEPD",
  fullName: "Agencia Española de Protección de Datos",
  url: "https://www.aepd.es/",
} as const;
/** Google Analytics data retention (set the same in GA Admin → Data retention). */
export const GA_RETENTION_MONTHS = 14;
/** Emails are deleted at the latest after this many months. */
export const EMAIL_RETENTION_MONTHS = 12;
/** Last text change of the text pages (sitemap lastmod); change it with the text. */
export const TEXT_PAGE_UPDATED: Readonly<Record<string, string>> = {
  "/about/": "2026-12-07",
  "/contact/": "2026-12-07",
  "/data-sources/": "2026-12-08",
  "/privacy/": LEGAL_UPDATED,
  "/terms/": LEGAL_UPDATED,
};
/** Text pages whose content also comes from the data (lastmod = the later date). */
export const DATA_TEXT_PAGES: readonly string[] = ["/data-sources/"];

/**
 * Search / answer crawlers named in robots.txt (resources/docs/SEO-KEYWORDS.md §5).
 * They are allowed like everyone else; naming them keeps them allowed if the
 * "*" group ever gets stricter. Training crawlers fall under "*" (allowed).
 */
export const ANSWER_CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
] as const;
/** Data files are for the tools, not for search results (page text has the facts). */
export const ROBOTS_DISALLOW = "/data/";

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

/* ---------- Radius tool limits (home page) ---------- */

/** Most center points in one radius search. */
export const MAX_CENTERS = 10;
/** Most rings around each center. */
export const MAX_RINGS = 3;
/** Radius limits for the number box (same unit as the search: mi or km). */
export const RADIUS_MIN = 0.5;
export const RADIUS_MAX = 500;
export const RADIUS_STEP = 0.5;
/** The slider stops here; bigger values go in the number box. */
export const RADIUS_SLIDER_MAX = { mi: 100, km: 160 } as const;
/** Default rings when the user picks 1, 2 or 3 rings. */
export const DEFAULT_RINGS = { mi: [5, 10, 20], km: [8, 16, 32] } as const;
/** Most ZIP codes read from one pasted list. */
export const BULK_LIMIT = 1000;
/** Radius of the hero "ZIP codes near me" button (miles). */
export const NEAR_ME_DEFAULT_MILES = 10;
/** Example search shown when the home page opens without a share link. */
export const DEFAULT_CENTER_QUERY = "77002";
/** Above this many ZIP shapes the map draws points only (keeps the page fast). */
export const MAP_SHAPE_LIMIT = 2500;
/** In "center" mode the map loads ZIP shapes only when the search covers at most this many states. */
export const MAP_SHAPE_MAX_STATES = 4;
/** ZIPs this much beyond the largest ring are drawn grey on the map for context. */
export const MAP_CONTEXT_FACTOR = 1.5;
/** Rows shown at once in the results table ("Show more" adds the next batch). */
export const TABLE_PAGE_SIZE = 300;
/** Extra miles of grey context ZIPs around the largest ring. */
export const MAP_CONTEXT_EXTRA_MI = 2;
/** Room around the largest ring when the map fits the search (4%). */
export const MAP_FIT_PADDING = 1.04;
/** Extra miles around a single ZIP when the table asks a map to show it. */
export const FOCUS_MARGIN_MI = 1.5;

/**
 * Credits on the site (SR 2026-12-07): the footer has two short lines, every
 * tool one short note; full credits and licences only on /data-sources/.
 */
export const TOOL_NOTE = "Shapes: Census 2020 ZCTAs, not USPS delivery areas";
export const FOOTER_DISCLAIMER =
  "AreaZips is not affiliated with USPS. ZIP Code™ is a USPS trademark.";
export const FOOTER_DATA = "Data: US Census, HUD, GeoNames (CC BY 4.0)";

/** Copy-ready credit line for people who reuse a map or list (/data-sources/, /terms/). */
export const CREDIT_LINE =
  "Map by AreaZips (areazips.com). Data: GeoNames (CC BY 4.0), US Census Bureau, HUD.";

/** Must-show notes in exported files (CSV / Excel / KML) and the map PNG. */
export const ZCTA_NOTE =
  "Map shapes are Census 2020 ZCTAs, not official USPS delivery areas.";
export const DATA_CREDITS =
  "Data: US Census Bureau (2020 ZCTA, ACS), HUD, GeoNames (CC BY 4.0).";
/**
 * Map PNG footer only: SR chose a SHORT wording for the picture (2026-12-06),
 * so the summary line keeps room. The website keeps DATA_CREDITS / ZCTA_NOTE.
 * Do not merge these with the long ones (tests/unit/png-columns.test.ts).
 */
export const PNG_DATA_CREDITS = "Data: US Census, HUD, GeoNames (CC BY 4.0)";
export const PNG_ZCTA_NOTE =
  "Map shapes: Census ZCTAs, not USPS delivery areas.";
/** Map center before any search point exists (middle of the 48 states). */
export const MAP_FALLBACK_CENTER = { lat: 39.8, lng: -98.6 } as const;
/** Idle loading of map shapes: wait at most this long; fallback delay without requestIdleCallback. */
export const IDLE_TIMEOUT_MS = 1500;
export const IDLE_FALLBACK_MS = 200;

/* ---------- Exports and street map ---------- */

/**
 * Google Ads "Add locations in bulk" takes up to 1,000 lines per paste
 * (support.google.com/google-ads/answer/1722043, checked 2026-12-05).
 */
export const GOOGLE_ADS_PASTE_LIMIT = 1000;
/**
 * Longest bulk list (characters) a share link carries (~150 ZIP pairs); a
 * longer list is shared as a file instead, so links stay short and work everywhere.
 */
export const SHARE_LIST_MAX_CHARS = 1500;
/**
 * Street map styles (OpenFreeMap, free, no key), one per site theme so the
 * map colors from the tokens read well. Change the look or provider here.
 */
export const STREET_MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;
/**
 * Detailed ZIP shapes (shapes-detail/{zip3}.json) load on the SVG map and the street
 * map from this web-map zoom level on, if the files in view add up to at most this
 * much (gzip KB); a bigger view keeps the light shapes. Zoom numbers are MapLibre's
 * (512 px tiles). 11 keeps the default example (10 mi rings ≈ zoom 9.3–10.1) on the
 * light shapes, so the first load stays small.
 */
export const DETAIL_MIN_ZOOM = 11;
export const DETAIL_MAX_KB = 300;

/** Side panels of tool layouts can be closed from this screen width on (CSS uses the same value). */
export const PANEL_COLLAPSE_MIN_PX = 1024;
/** Wide screens: three columns, panels can close, smart height. */
export const WIDE_QUERY = `(min-width: ${PANEL_COLLAPSE_MIN_PX}px)`;
/**
 * Short laptop screens: stats bar notes in "?" tips, map key folded at first.
 * Same numbers as the @media in styles/tool-layout/help-smart.css.
 */
export const COMPACT_MAX_H_PX = 789;
export const COMPACT_QUERY = `${WIDE_QUERY} and (max-height: ${COMPACT_MAX_H_PX}px)`;

/* ---------- ZIP code map (/zip-code-map/) ---------- */

/** Radius of the "ZIP codes within N miles of …" link on the map's detail card (miles). */
export const MAP_RADIUS_LINK_MILES = 10;
/** The "ZIPs in view" list updates this long after the map stops moving. */
export const MAP_VIEW_DELAY_MS = 150;

/** localStorage key: map key (legend) open or closed, on every map. */
export const MAP_KEY_STORAGE_KEY = "az-map-key";
/** Optional columns shown in the bulk tables (components/ui/ColumnsMenu). */
export const COLUMNS_STORAGE_KEY = {
  county: "az-cols-county",
  distance: "az-cols-distance",
  state: "az-cols-state",
  city: "az-cols-city",
} as const;

/* ---------- ZIP code distance and county lookup ---------- */

/** Example the distance tool opens with (no link in the URL). */
export const DISTANCE_EXAMPLE = { from: "77002", to: "77584" } as const;
/** Example pasted into the bulk distance box. */
export const DISTANCE_BULK_EXAMPLE =
  "77002, 77005\n77002 77401\n10001, 02108\n77030\n77506";
/** Example the county lookup opens with: a ZIP split between two counties. */
export const COUNTY_EXAMPLE_ZIP = "77083";
/** Example pasted into the bulk county box (incl. a leading-zero and a CT ZIP). */
export const COUNTY_BULK_EXAMPLE = "77002\n77083\n02108\n06103\n90210\n99999";
/** Two points closer than this (miles) are "at the same place": no direction. */
export const SAME_PLACE_MI = 0.05;
/** Distances shown in the static example table. */
export const DISTANCE_EXAMPLE_ROWS = 12;
/** Places a "Did you mean" list names (each loads one state file, GUI audit A). */
export const PLACE_CHOICES_SHOWN = 6;
/** ZIP codes of a place the county tool offers to pick. */
export const GROUP_ZIPS_SHOWN = 12;
/* ---------- State / city pages (/zip-codes/) ---------- */

/** Grey context around a city on its map: the city's box grown by this share per side. */
export const CITY_CONTEXT_MARGIN = 0.2;
/** Room around a state's / city's ZIPs when the map fits them (share per side): they fill ≥ 88 %. */
export const PAGE_VIEW_PADDING = 0.03;
/** County cards on a state page, and ZIP chips per card (a city shows every county). */
export const STATE_COUNTY_CARDS = 12;
export const STATE_CARD_ZIPS = 24;
/** Smallest map box side in degrees, so ZIPs at one point still show an area. */
export const MIN_SPAN_DEG = 0.08;
/** The page hash follows the search box this long after typing stops. */
export const HASH_WRITE_DELAY_MS = 300;
/** Counties named on a map key; with more they share colors. */
export const LEGEND_MAX = 6;

/** ZIPs listed per county card before "and N more". */
export const COUNTY_CARD_MAX_ZIPS = 60;
/**
 * Counties of the "ZIP codes by county" cards: one per launch state (SR 2026-12-05):
 * Harris TX, Los Angeles CA, Miami-Dade FL, Kings (Brooklyn) NY, Bergen NJ.
 */
export const COUNTY_CARDS: readonly { fips: string; state: string }[] = [
  { fips: "48201", state: "tx" },
  { fips: "06037", state: "ca" },
  { fips: "12086", state: "fl" },
  { fips: "36047", state: "ny" },
  { fips: "34003", state: "nj" },
];
