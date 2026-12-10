/**
 * Small pure steps between the raw search result and what the tool shows:
 * state filter, filter options, area / PO split, grey "nearby" ZIPs, colors
 * and the pasted-list distances.
 */

import { distanceMiles, type LatLng } from "./geo";
import { nearestCenter, type ZipHit, type ZipRecord } from "./inclusion";
import { parseQuery } from "@/lib/us/zip-input";

/** Hits in one state (lowercase code), or all hits for null. */
export function filterByState(
  hits: readonly ZipHit[],
  state: string | null,
): readonly ZipHit[] {
  return state ? hits.filter((h) => h.zip.state.toLowerCase() === state) : hits;
}

/**
 * [code, name] options for the state filter: states found in the result, plus
 * the selected one (so a share link's filter stays visible). Sorted by code.
 */
export function stateFilterOptions(
  hits: readonly ZipHit[],
  selected: string | null,
  names: Readonly<Record<string, string>>,
): [string, string][] {
  const codes = new Set(hits.map((h) => h.zip.state.toLowerCase()));
  if (selected) codes.add(selected);
  return [...codes].sort().map((c) => [c, names[c] ?? c.toUpperCase()]);
}

/** Split hits into area ZIPs and PO Box / unique ZIPs (order kept). */
export function splitByType(hits: readonly ZipHit[]): {
  area: ZipHit[];
  po: ZipHit[];
} {
  const area: ZipHit[] = [];
  const po: ZipHit[] = [];
  for (const h of hits) (h.zip.type === "area" ? area : po).push(h);
  return { area, po };
}

/** Area ZIPs within `miles` of any center that are not hits (drawn grey for context). */
export function nearbyZips(
  zips: readonly ZipRecord[],
  hits: readonly ZipHit[],
  centers: readonly LatLng[],
  miles: number,
): ZipRecord[] {
  const hit = new Set(hits.map((h) => h.zip.zip));
  return zips.filter(
    (z) =>
      z.type === "area" &&
      !hit.has(z.zip) &&
      centers.some((c) => distanceMiles(c, z) <= miles),
  );
}

/**
 * CSS class for a hit's color: ring color (r0–r2) with one center, center color
 * (k0–k9) with several. `colors` maps a resolved center to its field index, so map,
 * table and panel dots match; null = one center.
 */
export function hitColorClass(
  hit: ZipHit,
  colors: readonly number[] | null,
): string {
  return colors
    ? centerColorClass(colors, hit.centerIndex)
    : `r${hit.ringIndex}`;
}

/** Color class of resolved center `i` when there are several centers. */
export function centerColorClass(colors: readonly number[], i: number): string {
  return `k${colors[i] ?? i}`;
}

/** One pasted ZIP with its nearest center (index into the centers) and distance. */
export type PasteRow = {
  zip: string;
  record: ZipRecord | null;
  centerIndex: number | null;
  miles: number | null;
};

/**
 * Distance from each pasted ZIP to the nearest current center. Worked out on
 * every render, so the numbers follow the radius search when a center moves.
 */
export function pasteRows(
  zips: readonly string[],
  found: ReadonlyMap<string, ZipRecord>,
  centers: readonly LatLng[],
): PasteRow[] {
  return zips.map((zip) => {
    const record = found.get(zip) ?? null;
    const near = record ? nearestCenter(record, centers) : null;
    return {
      zip,
      record,
      centerIndex: near?.centerIndex ?? null,
      miles: near?.miles ?? null,
    };
  });
}

/**
 * Readable name of a radius center for lists: "Center 1 · 77002" or
 * "Center 2 · Katy, TX"; a map click / my location (coordinates) is
 * "Map point 1" – never raw coordinates (GUI audit B). `fieldIndex` = 0-based.
 */
export function centerName(label: string, fieldIndex: number): string {
  const n = fieldIndex + 1;
  // A no-break space: "Center 1" never splits, a line break only after "·".
  return parseQuery(label).kind === "point"
    ? `Map\u00a0point\u00a0${n}`
    : `Center\u00a0${n} · ${label.trim()}`;
}
