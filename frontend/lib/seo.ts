import type { Metadata } from "next";
import { INCLUSION_MODES } from "@/lib/search/inclusion";
import { MAX_CENTERS, OG_IMAGE_PATH, SITE_NAME, SITE_URL } from "./site";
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
    title: "ZIP Codes Within a Radius – Free Map, List & Excel | AreaZips",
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
    description:
      "Free ZIP code distance calculator: straight-line miles and km between two ZIP codes, or paste a list for bulk distances and download to Excel.",
  },
  county: {
    path: "/county-by-zip-code/",
    og: "county-by-zip-code",
    title: "County by ZIP Code – Find Any ZIP’s County | AreaZips",
    description:
      "Find the county for any ZIP code, with county FIPS code and the share of addresses in each county for split ZIPs. Bulk lookup with Excel export. Free.",
  },
  hub: {
    path: "/zip-codes/",
    title: "ZIP Codes by State – Maps and Full Lists | AreaZips",
    description:
      "Browse US ZIP codes by state. Each state has a ZIP code map and a full list with city, county and population that you can download to Excel.",
  },
  dataSources: {
    path: "/data-sources/",
    title: "Data Sources – Where AreaZips ZIP Code Data Comes From | AreaZips",
    description:
      "Where AreaZips gets its ZIP code data: GeoNames, US Census Bureau 2020 ZCTA boundaries and ACS estimates, and HUD ZIP–county files. Licences, versions and limits.",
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
      "Contact AreaZips to report a data mistake or a bug, or to suggest a ZIP code tool. We read every message.",
  },
  privacy: {
    path: "/privacy/",
    title: "Privacy Policy | AreaZips",
    description:
      "How AreaZips handles your data: no accounts, searches run in your browser, cookie-free analytics, and how ads and the street map work.",
  },
  terms: {
    path: "/terms/",
    title: "Terms of Use | AreaZips",
    description:
      "The terms for using AreaZips: free use with credit, no guarantee of accuracy, not affiliated with the USPS, and third-party services.",
  },
} as const satisfies Record<string, PageMeta>;

/** Metadata fields for a state page. */
export function stateMeta(
  state: State,
  path: string,
  noindex = false,
): PageMeta {
  return {
    path,
    noindex,
    og: state.code,
    title: `${state.name} ZIP Codes – Map and Full List by County and City | AreaZips`,
    description: `${state.name} ZIP codes on a map and in a full list with city, county, land area and population. Filter by county and download to Excel.`,
  };
}

/** Metadata fields for a city page, with its ZIP count from the data. */
export function cityMeta(
  city: City,
  path: string,
  zips: number,
  noindex = false,
): PageMeta {
  const place = `${city.name}, ${stateAbbr(city.state)}`;
  const n = zips.toLocaleString("en-US");
  return {
    path,
    noindex,
    og: `${city.state}-${city.slug}`,
    title: `${place} ZIP Codes – Map and Full List (${n} ZIPs) | AreaZips`,
    description: `All ${n} ${place} ZIP codes on a map and in a full list with county, land area and population. Filter, sort and download to Excel.`,
  };
}
