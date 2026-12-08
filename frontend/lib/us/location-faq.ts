/**
 * FAQ answers of the state and city pages, written from that page's own
 * numbers (no answer is the same sentence on every page). Pure, tested.
 */

import type { FaqItem } from "@/lib/json-ld";
import {
  andList,
  formatCount,
  formatDecimal,
  plural,
} from "@/lib/search/totals";
import { formatShare } from "./county-shares";
import type {
  CountyGroup,
  NearZip,
  SplitExample,
  TopZip,
} from "./location-facts";

/** "3 counties" / "1 county" / "5 boroughs" (NYC's counties are its boroughs). */
export function groupsLabel(n: number, boroughs: boolean): string {
  return boroughs ? plural(n, "borough") : plural(n, "county", "counties");
}

/** Everything the answer box, facts and FAQ say about one page. */
export type LocationSummary = {
  /** "Texas", "Houston", "New York City". */
  name: string;
  /** "Texas" or "Houston, TX". */
  place: string;
  /** Short name of a launch city ("NYC"), else null. */
  short: string | null;
  kind: "state" | "city";
  zips: number;
  area: number;
  po: number;
  /** Lowest and highest ZIP, or null when the page file has none (noindex). */
  range: [string, string] | null;
  groups: readonly CountyGroup[];
  /** New York City: the groups are boroughs. */
  boroughs: boolean;
  landSqMi: number;
  population: number;
  /** Null when the page file has no such fact (the page is then noindex). */
  largest: TopZip | null;
  smallest: TopZip | null;
  mostPeople: TopZip | null;
  /** ZIPs whose addresses are in more than one county (HUD). */
  splitCount: number;
  splitExample: SplitExample | null;
  hudVersion: string;
  acsLabel: string;
  /** City pages: area ZIP with people nearest the center + the plain nearest area ZIP. */
  downtown: NearZip | null;
  nearestToCenter: NearZip | null;
  /** "downtown Houston" (city) or "Houston" (state: its biggest city). */
  centerLabel: string | null;
  /** State pages: places with the most ZIPs, and how many places in all. */
  topPlaces: readonly { name: string; zips: number }[];
  placeCount: number;
};

const sqmi = (n: number) => `${formatDecimal(n)} square miles`;
/** "77044 (Ozona)" on state pages; the city page's own ZIPs need no place. */
const zipAt = (s: LocationSummary, z: TopZip) =>
  s.kind === "state" || z.place !== s.name ? `${z.zip} (${z.place})` : z.zip;

/** "Harris County (229), Dallas County (157) and El Paso County (145)". */
function listGroups(groups: readonly CountyGroup[], max: number): string {
  return andList(
    groups
      .slice(0, max)
      .map((g) => `${g.label} (${formatCount(g.zips.length)})`),
  );
}

function countAnswer(s: LocationSummary): string {
  const where = s.boroughs ? " in its five boroughs" : "";
  return `${s.place} has ${plural(s.zips, "ZIP code")}${where}: ${plural(s.area, "area ZIP")} with a map shape and ${formatCount(s.po)} PO Box or unique ZIPs.${s.range ? ` They run from ${s.range[0]} to ${s.range[1]}.` : ""}`;
}

function largestAnswer(s: LocationSummary): string | null {
  if (!s.largest) return null;
  const small = s.smallest
    ? ` The smallest area ZIP is ${zipAt(s, s.smallest)} at ${sqmi(s.smallest.value)}.`
    : "";
  return `By land area, ${zipAt(s, s.largest)} is the largest at ${sqmi(s.largest.value)}.${small}`;
}

function peopleAnswer(s: LocationSummary): string | null {
  if (!s.mostPeople) return null;
  return `${zipAt(s, s.mostPeople)}, with about ${formatCount(s.mostPeople.value)} people (${s.acsLabel} estimate). All ${plural(s.area, "area ZIP")} together have about ${formatCount(s.population)} people.`;
}

function splitAnswer(s: LocationSummary): string {
  const ex = s.splitExample;
  if (!s.splitCount || !ex)
    return `None of them has addresses in more than one county in the HUD-USPS ZIP–County file (${s.hudVersion}).`;
  const parts = ex.parts
    .map((p) => `${p.name} ${formatShare(p.share)}`)
    .join(" · ");
  return `${plural(s.splitCount, "ZIP code")} ${s.splitCount === 1 ? "has" : "have"} addresses in more than one county (HUD ${s.hudVersion}), for example ${ex.zip}: ${parts}.`;
}

function countyAnswer(s: LocationSummary): string {
  const n = s.groups.length;
  if (s.boroughs)
    return `New York City's ${formatCount(s.zips)} ZIP codes are in its five boroughs: ${listGroups(s.groups, 5)}. ${splitAnswer(s)}`;
  return `${s.name} ZIP codes are in ${plural(n, "county", "counties")}: ${listGroups(s.groups, 4)}${n > 4 ? ` and ${formatCount(n - 4)} more` : ""}. ${splitAnswer(s)}`;
}

function downtownAnswer(s: LocationSummary): string | null {
  const d = s.downtown;
  if (!d || !s.centerLabel) return null;
  const near = s.nearestToCenter;
  const closer =
    near && near.zip !== d.zip
      ? ` ${near.zip} is closer (${formatDecimal(near.miles)} mi), but it is a single building or has no residents (ACS estimate).`
      : "";
  return `${d.zip} is the residential area ZIP closest to ${s.centerLabel} (${formatDecimal(d.miles)} mi, straight line).${closer}`;
}

/** One FAQ item, or none when its answer is missing (no data for it). */
function faqIf(question: string, answer: string | null): FaqItem[] {
  return answer ? [{ question, answer }] : [];
}

function downloadAnswer(s: LocationSummary): string {
  const from = s.centerLabel ? ` and miles from ${s.centerLabel}` : "";
  return `Yes. The Excel and CSV buttons under the list save all ${formatCount(s.zips)} ${s.name} ZIP codes, or only the ones your filters show, with type, county, land area, population${from}. ZIP codes are saved as text.`;
}

/** FAQ of a city page: count, largest, most people, counties, downtown ZIP, download. */
export function cityFaq(s: LocationSummary): FaqItem[] {
  const downtown = downtownAnswer(s);
  return [
    {
      question: `How many ZIP codes does ${s.name} have?`,
      answer: countAnswer(s),
    },
    ...faqIf(`What is the largest ZIP code in ${s.name}?`, largestAnswer(s)),
    ...faqIf(`Which ${s.name} ZIP code has the most people?`, peopleAnswer(s)),
    {
      question: s.boroughs
        ? `Which boroughs do New York City ZIP codes cover?`
        : `What county is ${s.name} in?`,
      answer: countyAnswer(s),
    },
    ...(downtown
      ? [
          {
            question: `What is the ZIP code for downtown ${s.name}?`,
            answer: downtown,
          },
        ]
      : []),
    {
      question: `Can I download all ${s.name} ZIP codes?`,
      answer: downloadAnswer(s),
    },
  ];
}

function placesAnswer(s: LocationSummary): string {
  const [first, ...rest] = s.topPlaces;
  const then = rest
    .map((p) => `${p.name} (${formatCount(p.zips)})`)
    .join(" and ");
  return `${first.name}, with ${plural(first.zips, "ZIP code")}${then ? `, then ${then}` : ""}. ${s.name} ZIP codes carry ${formatCount(s.placeCount)} different place names (GeoNames).`;
}

/** FAQ of a state page: count, largest, most people, counties, splits, cities, download. */
export function stateFaq(s: LocationSummary): FaqItem[] {
  const top = s.groups[0];
  return [
    {
      question: `How many ZIP codes are in ${s.name}?`,
      answer: countAnswer(s),
    },
    ...faqIf(
      `Which ${s.name} ZIP code covers the most land?`,
      largestAnswer(s),
    ),
    ...faqIf(`Which ${s.name} ZIP code has the most people?`, peopleAnswer(s)),
    {
      question: `How many counties do ${s.name} ZIP codes cover?`,
      answer:
        `${plural(s.groups.length, "county", "counties")}. ${top ? `${listGroups(s.groups, 3)} have the most ZIP codes.` : ""}`.trim(),
    },
    {
      question: `Do ${s.name} ZIP codes cross county lines?`,
      answer: `${s.splitCount ? "Yes. " : "No. "}${splitAnswer(s)}`,
    },
    ...(s.topPlaces.length
      ? [
          {
            question: `Which ${s.name} city has the most ZIP codes?`,
            answer: placesAnswer(s),
          },
        ]
      : []),
    {
      question: `Can I download all ${s.name} ZIP codes to Excel?`,
      answer: downloadAnswer(s),
    },
  ];
}
