/**
 * The one place that loads ZIP data in the browser (files in public/data/{country}/).
 * Each file is fetched once per page visit and kept (decoded) in memory; pages and
 * components never fetch data files themselves.
 */

import {
  boundsOverlap,
  circleBounds,
  type LatLng,
  type LngLatBox,
  type Polygon,
} from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { shapePrefixes } from "@/lib/map/county-scene";
import { DATA_URL_BASE, LABELS } from "./country";
import { topologyToShapes, type Topology } from "./topojson";

export const DATA_BASE = DATA_URL_BASE;

export type StateInfo = {
  code: string;
  name: string;
  zips: number;
  area: number;
  po: number;
  /** [west, south, east, north] */
  bbox: [number, number, number, number];
};

/** Raw `zips/{st}.json` (see resources/docs/handoff/02-data-pipeline.md). */
export type RawStateZips = {
  v: number;
  state: string;
  fields: string[];
  places: string[];
  counties: [string, string][];
  rows: (string | number | null)[][];
};

const cache = new Map<string, Promise<unknown>>();

/**
 * Fetch a data file once and keep only the decoded result in memory
 * (not the raw JSON next to it). Failed loads are forgotten so a retry fetches again.
 */
function loadDecoded<T, R>(path: string, decode: (raw: T) => R): Promise<R> {
  let p = cache.get(path) as Promise<R> | undefined;
  if (!p) {
    p = fetch(`${DATA_BASE}/${path}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<T>;
      })
      .then(decode);
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p;
}

/** Plain-English message for any data loading error. */
export const DATA_ERROR =
  "Could not load ZIP data. Check your connection and try again.";

/** All 50 states + DC with ZIP counts and bounding boxes. */
export function loadStates(): Promise<StateInfo[]> {
  return loadDecoded(
    "states.json",
    (raw: { states: StateInfo[] }) => raw.states,
  );
}

/** 3-digit ZIP prefix → state codes that use it (tells us which state file holds a ZIP). */
export function loadZip3(): Promise<Record<string, string[]>> {
  return loadDecoded(
    "zip3.json",
    (raw: { prefixes: Record<string, string[]> }) => raw.prefixes,
  );
}

/** Turn a raw state file into ZipRecords (names looked up, ZIP kept as text). */
export function decodeStateZips(raw: RawStateZips): ZipRecord[] {
  const col = (name: string) => raw.fields.indexOf(name);
  const [iZip, iType, iPlace, iCounty, iLat, iLng, iLand, iPop] = [
    "zip",
    "type",
    "place",
    "county",
    "lat",
    "lng",
    "land_sqmi",
    "pop",
  ].map(col);
  const state = raw.state.toUpperCase();
  return raw.rows.map((r) => {
    const county = raw.counties[r[iCounty] as number] ?? ["", ""];
    return {
      zip: String(r[iZip]),
      type: r[iType] === 1 ? "po" : "area",
      state,
      city: raw.places[r[iPlace] as number] ?? "",
      countyFips: county[0],
      county: county[1],
      lat: r[iLat] as number,
      lng: r[iLng] as number,
      landSqMi: (r[iLand] as number | null) ?? null,
      pop: (r[iPop] as number | null) ?? null,
    };
  });
}

/** All ZIP codes of one state (lowercase code, e.g. "tx"). */
export function loadStateZips(code: string): Promise<ZipRecord[]> {
  return loadDecoded(`zips/${code}.json`, decodeStateZips);
}

/** Simplified 2020 ZCTA shapes of one state: ZIP → polygons ([lng, lat]). */
export function loadStateShapes(code: string): Promise<Map<string, Polygon[]>> {
  return loadDecoded(`shapes/${code}.json`, (t: Topology) =>
    topologyToShapes(t),
  );
}

/** Outlines of all states (small file, the ZIP map's first view): state code → polygons. */
export function loadStatesOutline(): Promise<Map<string, Polygon[]>> {
  return loadDecoded("states-outline.json", (t: Topology) =>
    topologyToShapes(t, "st"),
  );
}

/** Neighbor ZIPs (shared ZCTA border) of one state's area ZIPs: ZIP → neighbor ZIPs. */
export function loadNeighbors(code: string): Promise<Map<string, string[]>> {
  return loadDecoded(
    `neighbors/${code}.json`,
    (raw: { zips: Record<string, string[]> }) =>
      new Map(Object.entries(raw.zips)),
  );
}

/** One county part of a ZIP: name, FIPS and share 0..1. */
export type CountyShare = { fips: string; name: string; share: number };

/** County split of a ZIP: HUD share of all addresses, Census share of land. */
export type CountySplit = { hud: CountyShare[]; land: CountyShare[] };

export type StateCountySplits = {
  /** HUD file quarter, e.g. "2026 Q2". */
  hudVersion: string;
  /** Data note for the state (Connecticut planning regions), or null. */
  note: string | null;
  zips: Map<string, CountySplit>;
};

type RawCountyFile = {
  hud: string;
  note: string | null;
  counties: [string, string | null][];
  zips: Record<string, [[number, number, number][], [number, number][]]>;
};

/** Decode county/{st}.json (format: resources/docs/handoff/02-data-pipeline.md). */
export function decodeCountySplits(raw: RawCountyFile): StateCountySplits {
  const part = (i: number, share: number): CountyShare => {
    const [fips, name] = raw.counties[i] ?? ["", null];
    return { fips, name: name ?? fips, share };
  };
  const zips = new Map<string, CountySplit>();
  for (const [zip, [hud, land]] of Object.entries(raw.zips)) {
    zips.set(zip, {
      hud: hud.map(([i, total]) => part(i, total)),
      land: land.map(([i, share]) => part(i, share)),
    });
  }
  return { hudVersion: raw.hud, note: raw.note, zips };
}

/** HUD address shares and Census land shares per ZIP of one state. */
export function loadCountySplits(code: string): Promise<StateCountySplits> {
  return loadDecoded(`county/${code}.json`, decodeCountySplits);
}

/** City / county name → state codes (most people first), for names starting with `letter`. */
export type NameIndex = {
  places: Record<string, string[]>;
  counties: Record<string, string[]>;
};

/** The name index file for a normalized name ("pasadena" → names/p.json). */
export function loadNameIndex(name: string): Promise<NameIndex> {
  // Every place and county name starts with a-z; anything else has no file.
  if (!/^[a-z]/.test(name)) return Promise.resolve({ places: {}, counties: {} });
  return loadDecoded(`names/${name[0]}.json`, (raw: NameIndex) => raw);
}

/** One detailed shape file: [west, south, east, north, gzip KB]. */
export type DetailEntry = [number, number, number, number, number];

/** ZIP3 prefix -> box and size of its detailed shape file (shapes-detail/index.json). */
export function loadDetailIndex(): Promise<Record<string, DetailEntry>> {
  return loadDecoded(
    "shapes-detail/index.json",
    (raw: { prefixes: Record<string, DetailEntry> }) => raw.prefixes,
  );
}

/** Full-detail 2020 ZCTA shapes of one 3-digit ZIP prefix: ZIP -> polygons. */
export function loadDetailShapes(
  prefix: string,
): Promise<Map<string, Polygon[]>> {
  return loadDecoded(`shapes-detail/${prefix}.json`, topologyToShapes);
}

/**
 * ZIP3 prefixes whose detail file overlaps the view box, or null when they add
 * up to more than `maxKb` (gzip) – then the view is too big for detail.
 */
export function detailPrefixesInView(
  index: Readonly<Record<string, DetailEntry>>,
  view: LngLatBox,
  maxKb: number,
): string[] | null {
  const hits = Object.keys(index).filter((p) => boundsOverlap(index[p], view));
  const kb = hits.reduce((sum, p) => sum + index[p][4], 0);
  return kb > maxKb ? null : hits.sort();
}

/** Detailed shapes of several prefixes, merged into one ZIP -> polygons map. */
export async function loadDetailForPrefixes(
  prefixes: readonly string[],
): Promise<Map<string, Polygon[]>> {
  const maps = await Promise.all(prefixes.map(loadDetailShapes));
  return new Map(maps.flatMap((m) => [...m]));
}

/** ZIP lists of several states, as one list. */
export async function loadZipsForStates(
  codes: readonly string[],
): Promise<ZipRecord[]> {
  return (await Promise.all(codes.map(loadStateZips))).flat();
}

/** Shapes of several states, merged into one ZIP → polygons map. */
export async function loadShapesForStates(
  codes: readonly string[],
): Promise<Map<string, Polygon[]>> {
  const maps = await Promise.all(codes.map(loadStateShapes));
  return new Map(maps.flatMap((m) => [...m]));
}

/** State files that can hold these ZIPs (by 3-digit prefix, see zip3.json). */
export async function statesForZips(
  zips: readonly string[],
): Promise<string[]> {
  const prefixes = await loadZip3();
  return [...new Set(zips.flatMap((z) => prefixes[z.slice(0, 3)] ?? []))];
}

/** Plain-English message when no state file is near the centers (e.g. a point in the ocean). */
export const OUTSIDE_DATA = LABELS.outsideData;

/**
 * Codes of the states whose box overlaps any circle (center + radius in miles).
 * Empty when every center is far from the US.
 */
export function statesNear(
  states: readonly StateInfo[],
  centers: readonly LatLng[],
  radiusMiles: number,
): string[] {
  const boxes = centers.map((c) => circleBounds(c, radiusMiles));
  return states
    .filter((s) => boxes.some((b) => boundsOverlap(b, s.bbox)))
    .map((s) => s.code);
}

export type ZipLookup = {
  record: ZipRecord | null;
  /** ZIPs that share the first 3 digits (for a "closest ZIP" hint when not found). */
  samePrefix: string[];
};

/** Find one ZIP code, loading only the state file(s) its prefix points to. */
export async function lookupZip(zip: string): Promise<ZipLookup> {
  const all = await loadZipsForStates(await statesForZips([zip]));
  const record = all.find((z) => z.zip === zip) ?? null;
  const samePrefix = all
    .filter((z) => z.zip.startsWith(zip.slice(0, 3)))
    .map((z) => z.zip);
  return { record, samePrefix };
}

/** Look up many ZIPs at once (pasted lists). Missing ZIPs are left out of the map. */
export async function lookupZips(
  zips: readonly string[],
): Promise<Map<string, ZipRecord>> {
  const all = await loadZipsForStates(await statesForZips(zips));
  const wanted = new Set(zips);
  const found = new Map<string, ZipRecord>();
  for (const z of all) if (wanted.has(z.zip)) found.set(z.zip, z);
  return found;
}

/**
 * Detailed shapes for these ZIPs: the ZIP3 files they need, `first`'s file
 * first, as many as fit in `maxKb` (gzip, from shapes-detail/index.json).
 * ZIPs outside the loaded files stay points.
 */
export async function loadDetailShapesFor(
  zips: readonly ZipRecord[],
  first: string,
  maxKb: number,
): Promise<Map<string, Polygon[]>> {
  const index = await loadDetailIndex();
  const sizes = Object.fromEntries(
    Object.entries(index).map(([p, e]) => [p, e[4]]),
  );
  return loadDetailForPrefixes(shapePrefixes(zips, first, sizes, maxKb));
}
