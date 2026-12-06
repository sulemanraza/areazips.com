/**
 * Bulk distance list: one pair per line ("77002, 10001" or "77002 10001"), or
 * one ZIP per line measured from a "From" ZIP. Every line keeps its own error,
 * so the table can say exactly what to fix. Pure functions (tested).
 */

import { BULK_LIMIT, SAME_PLACE_MI } from "@/lib/site";
import { ZIP_MESSAGES } from "@/lib/us/zip-input";
import {
  bearingDegrees,
  compassPoint,
  distanceMiles,
  type CompassPoint,
} from "./geo";
import type { ZipRecord } from "./inclusion";

export type DistanceLine = {
  /** 1-based line number in the pasted text. */
  line: number;
  from: string | null;
  to: string | null;
  /** What is wrong with this line (shown in the table), or null. */
  error: string | null;
};

export type ParsedDistanceList = {
  lines: DistanceLine[];
  /** More than `limit` non-empty lines: only the first ones were used. */
  truncated: boolean;
};

export const BULK_MESSAGES = {
  pair: "Put one pair per line: two ZIP codes, or one ZIP with the “From” ZIP.",
  needFrom: "Add a “From” ZIP for lines with one ZIP code.",
  notZip: (token: string) => `“${token}” is not a ZIP code.`,
} as const;

const ZIP_TOKEN = /^(\d{5})(?:-\d{4})?$/;

/** One token → ZIP or an error (same messages as every ZIP field). */
function readZip(token: string): { zip: string } | { error: string } {
  const m = token.match(ZIP_TOKEN);
  if (m) return { zip: m[1] };
  if (/^\d+$/.test(token)) {
    if (token.length === 4) return { error: ZIP_MESSAGES.fourDigits(token) };
    return {
      error: token.length < 5 ? ZIP_MESSAGES.tooShort : ZIP_MESSAGES.tooLong,
    };
  }
  return { error: BULK_MESSAGES.notZip(token.slice(0, 20)) };
}

/**
 * Read the pasted lines. Any separator (comma, space, semicolon, tab) between
 * the two ZIPs; blank lines are skipped; at most `limit` lines are used.
 * `fromZip` (already checked) is used for lines with one ZIP.
 */
export function parseDistanceLines(
  text: string,
  fromZip: string | null,
  limit = BULK_LIMIT,
): ParsedDistanceList {
  const lines: DistanceLine[] = [];
  let truncated = false;
  text.split(/\r?\n/).forEach((raw, i) => {
    const tokens = raw.split(/[\s,;]+/).filter(Boolean);
    if (!tokens.length) return;
    if (lines.length >= limit) {
      truncated = true;
      return;
    }
    const line = i + 1;
    if (tokens.length > 2) {
      lines.push({ line, from: null, to: null, error: BULK_MESSAGES.pair });
      return;
    }
    const read = tokens.map(readZip);
    const bad = read.find((r) => "error" in r);
    const zips = read.flatMap((r) => ("zip" in r ? [r.zip] : []));
    const [from, to] = zips.length === 2 ? zips : [fromZip, zips[0] ?? null];
    const error =
      bad && "error" in bad ? bad.error : from ? null : BULK_MESSAGES.needFrom;
    lines.push({ line, from: from ?? null, to: to ?? null, error });
  });
  return { lines, truncated };
}

/** Every ZIP the lines need looked up (no duplicates). */
export function zipsOfLines(lines: readonly DistanceLine[]): string[] {
  return [...new Set(lines.flatMap((l) => (l.error ? [] : [l.from!, l.to!])))];
}

export type DistanceRow = DistanceLine & {
  fromRecord: ZipRecord | null;
  toRecord: ZipRecord | null;
  miles: number | null;
  direction: CompassPoint | null;
};

/** Distances for the parsed lines; ZIPs missing from the data become line errors. */
export function distanceRows(
  lines: readonly DistanceLine[],
  found: ReadonlyMap<string, ZipRecord>,
): DistanceRow[] {
  return lines.map((l) => {
    const empty = {
      fromRecord: null,
      toRecord: null,
      miles: null,
      direction: null,
    };
    if (l.error) return { ...l, ...empty };
    const a = found.get(l.from!) ?? null;
    const b = found.get(l.to!) ?? null;
    const missing = !a ? l.from! : !b ? l.to! : null;
    if (missing)
      return { ...l, ...empty, error: ZIP_MESSAGES.notFound(missing) };
    const miles = distanceMiles(a!, b!);
    return {
      ...l,
      fromRecord: a,
      toRecord: b,
      miles,
      // Same place (e.g. the same ZIP twice): no direction, not "north".
      direction:
        miles < SAME_PLACE_MI ? null : compassPoint(bearingDegrees(a!, b!)),
    };
  });
}
