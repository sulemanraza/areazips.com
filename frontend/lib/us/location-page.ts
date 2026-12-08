/**
 * Everything a state or city page shows, put together from its page file and
 * the state's ZIP list (pure: the build reads the files, tests pass them in).
 */

import type { StateCountySplits } from "@/lib/data/loaders";
import type { FaqItem } from "@/lib/json-ld";
import type { LatLng } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { groupTotals } from "@/lib/search/zip-facts";
import { encodeMapHash } from "@/lib/search/map-url";
import { formatCount, plural, slugify } from "@/lib/search/totals";
import {
  rowTotals,
  sortRows,
  toLocRows,
  type LocRow,
  type LocTotals,
} from "@/lib/search/location-list";
import {
  countyGroups,
  downtownZip,
  nearbyPlaces,
  needsNoindex,
  pickMembers,
  placeCounts,
  smallestAreaZip,
  splitFacts,
  type CityPageFile,
  type NearZip,
  type StatePageFile,
} from "./location-facts";
import { cityFaq, stateFaq, type LocationSummary } from "./location-faq";
import {
  cityPath,
  getCity,
  LAUNCH_CITIES,
  stateAbbr,
  statePath,
} from "./locations";

/** Rows in the static HTML (the rest come from the data file in the browser). */
export const STATIC_ROWS = 100;
/** Places listed as "Cities near …" on a city page. */
export const NEARBY_PLACES = 8;
/** Place cards before the "all places" list on a state page. */
export const TOP_PLACES = 48;

export type LocationCenter = LatLng & {
  /** "downtown Houston" (city page) or "Houston" (state page: biggest city). */
  label: string;
  /** Name on the map pin. */
  pin: string;
  source: string;
};

/** A place link: its city page, else the ZIP code map search. */
export type PlaceLink = {
  name: string;
  zips: number;
  href: string;
  miles?: number;
};

export type LocationPage = {
  kind: "state" | "city";
  state: string;
  slug: string | null;
  name: string;
  place: string;
  path: string;
  noindex: boolean;
  summary: LocationSummary;
  center: LocationCenter | null;
  /** City pages: which ZIPs count (rule text from the pipeline). */
  rule: string | null;
  /** City pages: the city's ZIPs; null = every ZIP of the state. */
  members: string[] | null;
  /** County filter (New York City: boroughs). */
  countyOptions: { fips: string; label: string }[];
  firstRows: LocRow[];
  totals: LocTotals;
  /** State: places by ZIP count; city: nearby places by distance. */
  places: PlaceLink[];
  /** Launch city pages in this state (state page: shown first). */
  cityPages: { name: string; href: string }[];
  /** Data note of the state (Connecticut planning regions), or null. */
  note: string | null;
  faq: FaqItem[];
};

export type LocationInput = {
  stateZips: readonly ZipRecord[];
  splits: StateCountySplits;
  acsLabel: string;
};

/** A link line under a state's answer box to its namesake city page. */
export type FeaturedCity = {
  name: string;
  href: string;
  zips: number;
  groups: number;
  boroughs: boolean;
};

/**
 * The launch city whose name starts with the state's name (New York →
 * New York City): most searches for "{state} ZIP codes" mean that city.
 */
export function namesakeCity(state: string, stateName: string) {
  return LAUNCH_CITIES.find(
    (c) => c.state === state && c.name.startsWith(stateName),
  );
}

/** "Looking for New York City? 311 ZIPs in the 5 boroughs". */
export function featuredCityText(f: FeaturedCity): string {
  const where = f.boroughs
    ? `the ${formatCount(f.groups)} boroughs`
    : plural(f.groups, "county", "counties");
  return `Looking for ${f.name}? ${formatCount(f.zips)} ZIPs in ${where}`;
}

/** Link of a place: its launch city page if there is one, else the map search. */
export function placeHref(name: string, state: string): string {
  const page = LAUNCH_CITIES.find(
    (c) => c.state === state && (c.name === name || c.slug === slugify(name)),
  );
  return page
    ? cityPath(page)
    : `/zip-code-map/${encodeMapHash({ q: `${name}, ${stateAbbr(state)}` })}`;
}

type Common = {
  kind: "state" | "city";
  name: string;
  place: string;
  short?: string;
  file: StatePageFile | CityPageFile;
  members: ZipRecord[];
  center: LocationCenter | null;
  boroughs: CityPageFile["county_groups"];
  downtown: NearZip | null;
  nearest: NearZip | null;
  topPlaces: { name: string; zips: number }[];
  placeCount: number;
};

function summaryOf(c: Common, inp: LocationInput): LocationSummary {
  const f = c.file;
  const small = smallestAreaZip(c.members);
  const sums = groupTotals(c.members);
  return {
    name: c.name,
    place: c.place,
    short: c.short ?? null,
    kind: c.kind,
    zips: f.zips,
    area: f.area_zips,
    po: f.po_zips,
    range: f.zip_range,
    groups: countyGroups(c.members, c.boroughs),
    boroughs: !!c.boroughs,
    landSqMi: sums.landSqMi,
    population: sums.population,
    largest: f.largest_land,
    smallest: small
      ? { zip: small.zip, value: small.landSqMi!, place: small.city }
      : null,
    mostPeople: f.most_people,
    ...splitFacts(c.members, inp.splits),
    hudVersion: inp.splits.hudVersion,
    acsLabel: inp.acsLabel,
    downtown: c.downtown,
    nearestToCenter: c.nearest,
    centerLabel: c.center?.label ?? null,
    topPlaces: c.topPlaces,
    placeCount: c.placeCount,
  };
}

function rowsOf(
  members: readonly ZipRecord[],
  c: LocationCenter | null,
  s: StateCountySplits,
) {
  const rows = toLocRows(members, c, s.zips);
  return {
    firstRows: sortRows(rows, "zip", 1).slice(0, STATIC_ROWS),
    totals: rowTotals(rows),
  };
}

/** A state page's content (`file` = data/{cc}/pages/{st}.json). */
export function statePage(
  file: StatePageFile,
  inp: LocationInput,
): LocationPage {
  const members = pickMembers(inp.stateZips, file.zip_list);
  const big = file.biggest_city;
  const center = big
    ? {
        lat: big.lat,
        lng: big.lng,
        label: big.name,
        pin: big.name,
        source: big.source,
      }
    : null;
  // Most ZIPs first, ties by name (stable between builds).
  const cities = placeCounts(members);
  const summary = summaryOf(
    {
      kind: "state",
      name: file.name,
      place: file.name,
      file,
      members,
      center,
      boroughs: null,
      downtown: null,
      nearest: null,
      topPlaces: cities.slice(0, 3),
      placeCount: cities.length,
    },
    inp,
  );
  return {
    kind: "state",
    state: file.code,
    slug: null,
    name: file.name,
    place: file.name,
    path: statePath(file.code),
    noindex: needsNoindex(file),
    summary,
    center,
    rule: null,
    members: null,
    countyOptions: summary.groups
      .map((g) => ({ fips: g.fips, label: g.label }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    ...rowsOf(members, center, inp.splits),
    places: cities.map((p) => ({
      ...p,
      href: placeHref(p.name, file.code),
    })),
    cityPages: LAUNCH_CITIES.filter((c) => c.state === file.code).map((c) => ({
      name: `${c.name}, ${stateAbbr(c.state)}`,
      href: cityPath(c),
    })),
    note: inp.splits.note,
    faq: stateFaq(summary),
  };
}

/** A city page's content (`file` = data/{cc}/pages/{st}-{slug}.json). */
export function cityPage(file: CityPageFile, inp: LocationInput): LocationPage {
  const members = pickMembers(inp.stateZips, file.zip_list);
  const place = `${file.name}, ${stateAbbr(file.state)}`;
  const center = file.center
    ? {
        lat: file.center.lat,
        lng: file.center.lng,
        label: `downtown ${file.name}`,
        pin: file.name,
        source: file.center.source,
      }
    : null;
  const own = new Set(file.zip_list);
  const nearest = center ? downtownZip(members, center, false) : null;
  const summary = summaryOf(
    {
      kind: "city",
      name: file.name,
      place,
      short: getCity(file.state, file.slug)?.short,
      file,
      members,
      center,
      boroughs: file.county_groups,
      downtown: center ? downtownZip(members, center) : null,
      nearest,
      topPlaces: [],
      placeCount: 0,
    },
    inp,
  );
  const near = center
    ? nearbyPlaces(inp.stateZips, own, file.name, center, NEARBY_PLACES)
    : [];
  return {
    kind: "city",
    state: file.state,
    slug: file.slug,
    name: file.name,
    place,
    path: cityPath({ state: file.state, slug: file.slug, name: file.name }),
    noindex: needsNoindex(file),
    summary,
    center,
    rule: file.rule,
    members: file.zip_list,
    countyOptions: summary.groups.map((g) => ({
      fips: g.fips,
      label: g.label,
    })),
    ...rowsOf(members, center, inp.splits),
    places: near.map((p) => ({ ...p, href: placeHref(p.name, file.state) })),
    cityPages: [],
    note: inp.splits.note,
    faq: cityFaq(summary),
  };
}
