/**
 * "What stands out" sentences of a city page. Each rule looks at the city's
 * own data and returns a sentence only when the fact is notable, so pages
 * differ in what they say, not only in their numbers. Pure, tested; never
 * invents data (only counts, shares and names from the data files).
 */

import type { StateCountySplits } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  andList,
  formatCount,
  listWithMore,
  plural,
} from "@/lib/search/totals";

/** PO Box share differs from the state's by at least this many points (0.10 = 10). */
export const PO_SHARE_GAP = 0.1;
/** ZIP prefixes (first 3 digits) are named when a city uses at most this many. */
export const MAX_PREFIXES = 4;
/** Split ZIPs named in the sentence; the rest are "and N more". */
export const SPLIT_ZIPS_NAMED = 3;
/** Area ZIPs with people needed before the population range is worth a line. */
export const POP_RANGE_MIN_ZIPS = 5;

export type CityNoteInput = {
  /** "Houston". */
  name: string;
  /** "Texas". */
  stateName: string;
  members: readonly ZipRecord[];
  /** Every ZIP of the state (for the state's PO Box share). */
  stateZips: readonly ZipRecord[];
  splits: StateCountySplits;
  /** "ACS 5-year 2020–2024". */
  acsLabel: string;
  /** New York City: its counties are boroughs (county FIPS → borough name). */
  boroughs?: readonly { fips: string; label: string }[] | null;
};

/**
 * The state's name in a comparison: "New York State" when the city's own
 * name starts with it (New York City), so the two cannot be mixed up.
 */
export function stateLabel(stateName: string, cityName: string): string {
  return cityName.startsWith(stateName) ? `${stateName} State` : stateName;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const poShare = (zips: readonly ZipRecord[]) =>
  zips.length ? zips.filter((z) => z.type === "po").length / zips.length : 0;

/** PO Box / unique share of the city vs the state, when far apart. */
export function poShareNote(c: CityNoteInput): string | null {
  const city = poShare(c.members);
  const state = poShare(c.stateZips);
  if (!c.members.length || Math.abs(city - state) < PO_SHARE_GAP) return null;
  const po = c.members.filter((z) => z.type === "po").length;
  const way = city > state ? "higher" : "lower";
  return `PO Box and unique ZIPs are ${pct(city)} of ${c.name}’s ZIP codes (${formatCount(po)} of ${formatCount(c.members.length)}) – ${way} than across ${stateLabel(c.stateName, c.name)} (${pct(state)}).`;
}

/** The 3-digit ZIP prefixes the city uses, when there are only a few. */
export function prefixNote(c: CityNoteInput): string | null {
  const counts = new Map<string, number>();
  for (const z of c.members) {
    const p = z.zip.slice(0, 3);
    counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  if (!counts.size || counts.size > MAX_PREFIXES) return null;
  const list = [...counts].sort((a, b) => a[0].localeCompare(b[0]));
  if (list.length === 1)
    return `Every ${c.name} ZIP code starts with ${list[0][0]}.`;
  return `${c.name} ZIP codes start with ${andList(list.map(([p, n]) => `${p} (${plural(n, "ZIP")})`))}.`;
}

/** The ZIPs whose addresses lie in more than one county (HUD), by name (NYC: boroughs). */
export function splitZipsNote(c: CityNoteInput): string | null {
  // "Manhattan (New York County)" → "Manhattan": the sentence has its own brackets.
  const borough = new Map(
    c.boroughs?.map((b) => [b.fips, b.label.replace(/\s*\(.*\)$/, "")]),
  );
  const nameOf = (h: { fips: string; name: string }) =>
    borough.get(h.fips) ?? h.name;
  const split = c.members
    .map((z) => ({ zip: z.zip, hud: c.splits.zips.get(z.zip)?.hud ?? [] }))
    .filter((s) => s.hud.length > 1)
    .sort(
      (a, b) => b.hud[1].share - a.hud[1].share || a.zip.localeCompare(b.zip),
    );
  if (!split.length) return null;
  const list = listWithMore(
    split.map((s) => `${s.zip} (${s.hud.map(nameOf).join(" / ")})`),
    SPLIT_ZIPS_NAMED,
  );
  const verb = split.length === 1 ? "crosses" : "cross";
  const line = c.boroughs?.length ? "borough" : "county";
  return `${plural(split.length, `${c.name} ZIP code`)} ${verb} a ${line} line: ${list}.`;
}

/** Fewest vs most people among area ZIPs with people and land. */
export function populationRangeNote(c: CityNoteInput): string | null {
  const zips = c.members
    .filter(
      (z) => z.type === "area" && (z.pop ?? 0) > 0 && (z.landSqMi ?? 0) > 0,
    )
    .sort((a, b) => a.pop! - b.pop! || a.zip.localeCompare(b.zip));
  if (zips.length < POP_RANGE_MIN_ZIPS) return null;
  const low = zips[0];
  const high = zips[zips.length - 1];
  return `People per area ZIP range from about ${formatCount(low.pop!)} in ${low.zip} to ${formatCount(high.pop!)} in ${high.zip} (${c.acsLabel} estimates).`;
}

/** ZIPs this city shares with another launch city page (none = no sentence). */
export function sharedZipsNote(
  name: string,
  own: readonly string[],
  others: readonly { name: string; zips: readonly string[] }[],
): string | null {
  const mine = new Set(own);
  const parts = others
    .map((o) => ({ name: o.name, zips: o.zips.filter((z) => mine.has(z)) }))
    .filter((o) => o.zips.length);
  if (!parts.length) return null;
  const list = parts.map((o) => `${o.name} (${andList(o.zips)})`);
  return `${name} shares ZIP codes with ${andList(list)}.`;
}

/** The sentences from the city's own data, in a fixed order. */
export function cityNotes(c: CityNoteInput): string[] {
  return [
    poShareNote(c),
    prefixNote(c),
    splitZipsNote(c),
    populationRangeNote(c),
  ].filter((s): s is string => s !== null);
}
