/**
 * Every indexable launch URL (sitemap.xml, llms.txt): the fixed pages from
 * PAGE_META plus the launch states and cities that have data and are not
 * noindex. Node only (reads the location data at build time).
 */

import { loadCityPage, loadStatePage } from "@/lib/data/build-locations";
import type { LocationPage } from "@/lib/us/location-page";
import { LAUNCH_CITIES, LAUNCH_STATE_CODES } from "@/lib/us/locations";
import { PAGE_META } from "./seo";
import { DATA_TEXT_PAGES, TEXT_PAGE_UPDATED } from "./site";

/** Launch state and city pages with data, in launch order (states first). */
export function launchLocationPages(): LocationPage[] {
  const states = LAUNCH_STATE_CODES.map((st) => loadStatePage(st));
  const cities = LAUNCH_CITIES.map((c) => loadCityPage(c.state, c.slug));
  return [...states, ...cities].filter((p): p is LocationPage => p !== null);
}

/** Paths of all indexable pages ("/", "/zip-code-map/", …). */
export function indexablePaths(): string[] {
  const fixed = Object.values(PAGE_META).map((m) => m.path);
  const places = launchLocationPages()
    .filter((p) => !p.noindex)
    .map((p) => p.path);
  return [...fixed, ...places];
}

/**
 * sitemap lastmod of a page: text pages their own last edit (the data day too
 * if the page shows data), tools and location pages the data day.
 */
export function lastModifiedOf(path: string, dataDay: string): string {
  const text = TEXT_PAGE_UPDATED[path];
  if (!text) return dataDay;
  if (!DATA_TEXT_PAGES.includes(path)) return text;
  return text > dataDay ? text : dataDay;
}
