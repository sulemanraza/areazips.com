/**
 * Text of /llms.txt (llmstxt.org format, resources/docs/SEO-KEYWORDS.md §5):
 * what AreaZips is, its main pages with a one-line answer each, and where the
 * data comes from. Pure: the route gives it the numbers from the data.
 */

import { formatCount, plural } from "@/lib/search/totals";
import type { LocationSummary } from "@/lib/us/location-faq";
import { absoluteUrl, PAGE_META } from "./seo";
import { SITE_DESCRIPTION, SITE_NAME } from "./site";

export type LlmsInput = {
  totalZips: number;
  updated: string;
  places: readonly { path: string; summary: LocationSummary }[];
};

/** "Houston, TX has 171 ZIP codes (96 area, 75 PO Box or unique), 77002–77099, in 3 counties." */
export function placeAnswer(s: LocationSummary): string {
  const groups = s.boroughs ? "borough" : "county";
  const range = s.range ? `, ${s.range[0]}–${s.range[1]}` : "";
  return (
    `${s.place} has ${plural(s.zips, "ZIP code")} (${formatCount(s.area)} area, ` +
    `${formatCount(s.po)} PO Box or unique)${range}, in ` +
    `${plural(s.groups.length, groups, s.boroughs ? "boroughs" : "counties")}.`
  );
}

const link = (title: string, path: string, note: string) =>
  `- [${title}](${absoluteUrl(path)}): ${note}`;

/** The whole llms.txt file. */
export function llmsText({ totalZips, updated, places }: LlmsInput): string {
  const m = PAGE_META;
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `${SITE_NAME} covers ${plural(totalZips, "US ZIP code")} in the 50 states and DC (data updated ${updated}). ` +
      "Searches run in the browser; no account is needed. Map shapes are Census 2020 ZIP Code Tabulation Areas (ZCTAs), " +
      "not official USPS delivery areas. Distances are straight-line. Population figures are ACS 5-year estimates. " +
      `${SITE_NAME} is not affiliated with the USPS.`,
    "",
    "Updates and units: the data is rebuilt at most once a quarter, when new ACS or HUD files come out. " +
      "Distances are in miles (km in the tools), straight-line; land area is in square miles; " +
      "population is the ACS 5-year estimate per ZCTA; county shares are HUD shares of addresses.",
    "",
    "## Tools",
    link(
      "ZIP code radius tool",
      m.home.path,
      "every ZIP code within a radius of a ZIP, city or point; up to 10 centers; export to Excel, CSV, KML or Google Ads.",
    ),
    link(
      "US ZIP code map",
      m.zipMap.path,
      "search any ZIP, city or county and see ZIP code boundaries, colored by population, land area or county.",
    ),
    link(
      "ZIP code distance calculator",
      m.distance.path,
      "straight-line miles and km between two ZIP codes, or a pasted list of up to 1,000.",
    ),
    link(
      "County by ZIP code",
      m.county.path,
      "the county and county FIPS code of any ZIP, with each county's share of addresses (HUD) and of land (Census) for split ZIPs.",
    ),
    "",
    "## ZIP codes by state and city",
    link(
      "ZIP codes by state",
      m.hub.path,
      "maps and full lists of ZIP codes by state.",
    ),
    ...places.map((p) =>
      link(`${p.summary.place} ZIP codes`, p.path, placeAnswer(p.summary)),
    ),
    "",
    "## About the data",
    link(
      "Data sources",
      m.dataSources.path,
      "every source with licence, version and date; the rules we use (city membership, ZIP locations, downtown ZIP); limits; how to credit AreaZips.",
    ),
    link("About", m.about.path, "why AreaZips exists and who builds it."),
    link(
      "Contact",
      m.contact.path,
      "report a data error or suggest a feature.",
    ),
    "",
  ].join("\n");
}
