import type { Metadata } from "next";
import { INCLUSION_MODES } from "@/lib/search/inclusion";
import {
  BULK_LIMIT,
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  MAX_CENTERS,
  OG_IMAGE_PATH,
  SITE_NAME,
  SITE_URL,
  TITLE_MAX,
} from "./site";
import { formatCount, plural } from "@/lib/search/totals";
import type { LocationSummary } from "@/lib/us/location-faq";
import type { City, State } from "@/lib/us/locations";
import { stateAbbr } from "@/lib/us/locations";

export type PageMeta = {
  title: string;
  description: string;
  path: string;
  /** Keep this page out of search results (e.g. a city page with < 5 ZIPs). */
  noindex?: boolean;
  /** Own Open Graph image /og/{og}.png (lib/og/og-pages.ts); default /og-image.png. */
  og?: string;
};

/** Path of a page's Open Graph image. */
export function ogImagePath(og?: string): string {
  return og ? `/og/${og}.png` : OG_IMAGE_PATH;
}

/** Absolute URL for a site path ("/about/" → "https://areazips.com/about/"). */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * Next.js metadata for one page: title, description, canonical and Open Graph.
 * Titles are used as written (they already end with "| AreaZips").
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex,
  og,
}: PageMeta): Metadata {
  const url = absoluteUrl(path);
  return {
    title: { absolute: title },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description,
      url,
      images: [
        {
          url: absoluteUrl(ogImagePath(og)),
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Titles and descriptions of the fixed pages (from resources/docs/PAGES.md). */
export const PAGE_META = {
  home: {
    path: "/",
    title: "ZIP Code Radius Map – Find ZIP Codes Near Me | AreaZips",
    description: `Find every ZIP code within a radius of any ZIP or city. Free map, up to ${MAX_CENTERS} centers, ${INCLUSION_MODES.length} inclusion modes, and export to Excel, CSV, KML or Google Ads.`,
  },
  zipMap: {
    path: "/zip-code-map/",
    og: "zip-code-map",
    title: "US ZIP Code Map – Search ZIP Code Boundaries Free | AreaZips",
    description:
      "Free interactive US ZIP code map. Search any ZIP, city or county, see ZIP code boundaries, color by population or land area, and download the ZIP codes in view.",
  },
  distance: {
    path: "/zip-code-distance/",
    og: "zip-code-distance",
    title: "ZIP Code Distance Calculator – Miles Between ZIPs | AreaZips",
    description: `Free ZIP code distance calculator: the distance between ZIP codes in straight-line miles and km, for two ZIPs or a list of up to ${formatCount(BULK_LIMIT)}, with Excel export.`,
  },
  county: {
    path: "/county-by-zip-code/",
    og: "county-by-zip-code",
    title: "County by ZIP Code – Find Any ZIP’s County | AreaZips",
    description:
      "County by ZIP code lookup: the county and county FIPS code of any ZIP, with each county's share of addresses for split ZIPs. Free bulk lookup, Excel export.",
  },
  hub: {
    path: "/zip-codes/",
    title: "ZIP Codes by State – Maps and Full Lists | AreaZips",
    description:
      "A list of ZIP codes by state: each state has a ZIP code map and a full list with city, county, land area and population that you can download to Excel.",
  },
  dataSources: {
    path: "/data-sources/",
    title: "Data Sources – Where Our ZIP Code Data Comes From | AreaZips",
    description:
      "Where AreaZips gets its ZIP code data: Census 2020 ZCTA boundaries and ACS estimates, HUD ZIP–county files and GeoNames, with licences, versions and limits.",
  },
  about: {
    path: "/about/",
    title: "About AreaZips – Free US ZIP Code Maps and Tools",
    description:
      "AreaZips is a free, fast US ZIP code toolkit: radius search, ZIP code map, distance and county lookup, with state and city ZIP lists you can export to Excel.",
  },
  contact: {
    path: "/contact/",
    title: "Contact AreaZips",
    description:
      "Contact AreaZips by email to report a data mistake or a bug, or to suggest a new ZIP code tool. We read every message – please name the ZIP code and the page.",
  },
  privacy: {
    path: "/privacy/",
    title: "Privacy Policy | AreaZips",
    description:
      "How AreaZips handles your data: no accounts, searches stay in your browser, Cloudflare and Google Analytics statistics, your choices and your GDPR rights.",
  },
  terms: {
    path: "/terms/",
    title: "Terms of Use | AreaZips",
    description:
      "The terms for using AreaZips: free use with credit, fair use of the data, no guarantee of accuracy, not affiliated with the USPS, and Spanish law.",
  },
} as const satisfies Record<string, PageMeta>;

/** The first title that fits TITLE_MAX (else the shortest). */
export function fitTitle(options: readonly string[]): string {
  return (
    options.find((t) => t.length <= TITLE_MAX) ??
    [...options].sort((a, b) => a.length - b.length)[0]
  );
}

/** The first description within DESCRIPTION_MIN–MAX (else the first one). */
export function fitDescription(options: readonly string[]): string {
  return (
    options.find(
      (d) => d.length >= DESCRIPTION_MIN && d.length <= DESCRIPTION_MAX,
    ) ?? options[0]
  );
}

/** "{Name} ZIP Code Map & List – All N ZIP Codes | AreaZips", shortened to fit. */
function locationTitle(name: string, zips: number): string {
  const n = formatCount(zips);
  const head = `${name} ZIP Code Map & List`;
  return fitTitle([
    `${head} – All ${n} ZIP Codes | ${SITE_NAME}`,
    `${head} – ${n} ZIP Codes | ${SITE_NAME}`,
    `${head} – ${n} ZIPs | ${SITE_NAME}`,
    `${head} | ${SITE_NAME}`,
  ]);
}

/** Metadata fields for a state page; numbers from its summary. */
export function stateMeta(
  state: State,
  path: string,
  s: LocationSummary,
  noindex = false,
): PageMeta {
  const fact = `${state.name} has ${plural(s.zips, "ZIP code")} in ${plural(s.groups.length, "county", "counties")}.`;
  return {
    path,
    noindex,
    og: state.code,
    title: locationTitle(state.name, s.zips),
    description: fitDescription([
      `${fact} See them on a map and in a full list with city, county, land area and population. Filter by county and download to Excel.`,
      `${fact} See them on a map and in a full list with city, county, land area and population, and download to Excel.`,
      `${fact} Map and full list with city, county, land area and population; download to Excel.`,
    ]),
  };
}

/** Metadata fields for a city page; numbers from its summary. */
export function cityMeta(
  city: City,
  path: string,
  s: LocationSummary,
  noindex = false,
): PageMeta {
  const place = `${city.name}, ${stateAbbr(city.state)}`;
  const n = formatCount(s.zips);
  const groups = s.boroughs
    ? plural(s.groups.length, "borough")
    : plural(s.groups.length, "county", "counties");
  const downtown = s.downtown ? ` Downtown ZIP: ${s.downtown.zip}.` : "";
  return {
    path,
    noindex,
    og: `${city.state}-${city.slug}`,
    title: locationTitle(city.short ?? city.name, s.zips),
    description: fitDescription([
      `All ${n} ${place} ZIP codes on a map and in a full list with county, land area and population.${downtown} Filter, sort and download to Excel.`,
      `All ${n} ${place} ZIP codes in ${groups}, on a map and in a full list with county, land area and population. Filter, sort and download to Excel.`,
      `All ${n} ${place} ZIP codes on a map and in a full list with county, land area and population.${downtown} Download to Excel.`,
      `All ${n} ${place} ZIP codes in ${groups} on a map and in a full list with land area and population. Download to Excel.`,
    ]),
  };
}
