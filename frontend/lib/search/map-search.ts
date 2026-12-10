/**
 * What a ZIP / place field finds (ZIP map, distance, radius, county): one ZIP,
 * or a group of ZIPs (a city or a county) in one state. Names without a state
 * ("Pasadena") are looked up in the small name index (names/{letter}.json): a
 * name in one state is used as is; a name in several states gives a short
 * "Did you mean" list, largest first – never a silent pick (GUI audit A).
 * Field rules: lib/us/zip-input.ts.
 */

import {
  DATA_ERROR,
  loadNameIndex,
  loadStateZips,
  loadStates,
  lookupZip,
} from "@/lib/data/loaders";
import { COUNTY_SUFFIXES, splitCountyName } from "@/lib/us/county-name";
import {
  closestZipNumber,
  normalizeName,
  parseQuery,
  splitTrailingState,
  ZIP_MESSAGES,
} from "@/lib/us/zip-input";
import { GROUP_ZIPS_SHOWN, PLACE_CHOICES_SHOWN } from "@/lib/site";
import { stateCodeFor } from "./state-code";
import type { ZipRecord } from "./inclusion";

export type ZipGroup = {
  kind: "city" | "county";
  /** "Pasadena, TX" or "Harris County, TX". */
  name: string;
  /** Lowercase state code. */
  state: string;
  zips: ZipRecord[];
  /** Other states with the same name, most people first. */
  others: string[];
};

/** One place of a "Did you mean" list: "Springfield, IL" with 13 ZIP codes. */
export type PlaceChoice = { label: string; zips: number };

/** A name without its state found in several states: the places with the most people, most ZIP codes first. */
export type NameChoices = {
  /** The name as typed ("Springfield"). */
  name: string;
  choices: PlaceChoice[];
  /** States with the name that the list leaves out. */
  more: number;
};

export type MapSearchResult =
  | { kind: "zip"; record: ZipRecord }
  | { kind: "group"; group: ZipGroup }
  | { kind: "choices"; choices: NameChoices; message: string }
  | { kind: "error"; message: string };

/**
 * "Fort Bend County" / "harris county" → "fort bend" / "harris"; also tells
 * whether a county type was typed (any letter case).
 */
export function countyQuery(text: string): { key: string; typed: boolean } {
  const t = text.trim();
  const lower = t.toLowerCase();
  const suffix = COUNTY_SUFFIXES.find(
    (s) => lower.endsWith(s.toLowerCase()) && t.length > s.length,
  );
  const name = suffix ? t.slice(0, -suffix.length) : t;
  return { key: normalizeName(name), typed: !!suffix };
}

/** ZIPs of a state whose place name, or primary county, is `key` (normalized). */
export function matchInState(
  zips: readonly ZipRecord[],
  key: string,
  kind: ZipGroup["kind"],
): ZipRecord[] {
  return zips.filter((z) =>
    kind === "city"
      ? normalizeName(z.city) === key
      : normalizeName(splitCountyName(z.county)[0]) === key,
  );
}

function groupName(kind: ZipGroup["kind"], zips: ZipRecord[]): string {
  const z = zips[0];
  return `${kind === "city" ? z.city : z.county}, ${z.state}`;
}

/** The group in one state: the city first (unless "County" was typed), then the county. */
async function findInState(
  code: string,
  text: string,
  others: string[] = [],
): Promise<ZipGroup | null> {
  const { key, typed } = countyQuery(text);
  const zips = await loadStateZips(code);
  const kinds: ZipGroup["kind"][] = typed ? ["county"] : ["city", "county"];
  for (const kind of kinds) {
    const hit = matchInState(
      zips,
      kind === "city" ? normalizeName(text) : key,
      kind,
    );
    if (hit.length) {
      return {
        kind,
        name: groupName(kind, hit),
        state: code,
        zips: hit,
        others: others.filter((s) => s !== code),
      };
    }
  }
  return null;
}

/** States that have this name (index file), the state on screen first. */
async function statesWithName(
  text: string,
  active: string | null,
): Promise<string[]> {
  const { key, typed } = countyQuery(text);
  const index = await loadNameIndex(key).catch(() => null);
  if (!index) return [];
  const places = typed ? [] : (index.places[normalizeName(text)] ?? []);
  const states = [...places, ...(index.counties[key] ?? [])];
  const unique = [...new Set(states)];
  return active && unique.includes(active)
    ? [active, ...unique.filter((s) => s !== active)]
    : unique;
}

/** The "Did you mean" list for a name in 2+ states, else null (one place: no list). */
async function nameChoices(name: string): Promise<NameChoices | null> {
  const states = await statesWithName(name, null);
  if (states.length < 2) return null;
  const groups = await Promise.all(
    states.slice(0, PLACE_CHOICES_SHOWN).map((code) => findInState(code, name)),
  );
  const choices = groups
    .filter((g): g is ZipGroup => g !== null)
    .map((g) => ({ label: g.name, zips: g.zips.length }))
    // Largest first by the number shown (ZIP codes); ties keep most people first.
    .sort((a, b) => b.zips - a.zips);
  if (choices.length < 2) return null;
  return {
    name: name.trim(),
    choices,
    more: Math.max(0, states.length - PLACE_CHOICES_SHOWN),
  };
}

/**
 * A place name ("Springfield", "Pasadena TX", "Harris County" + state text):
 * its group (city first, then county), a "Did you mean" list, or not found.
 * Data errors throw (callers turn them into DATA_ERROR).
 */
export async function resolveName(
  city: string,
  stateText: string | null,
  active: string | null,
): Promise<MapSearchResult> {
  const notFound = {
    kind: "error",
    message: ZIP_MESSAGES.mapNotFound,
  } as const;
  if (stateText) {
    const code = await stateCodeFor(stateText);
    const group = code ? await findInState(code, city) : null;
    return group ? { kind: "group", group } : notFound;
  }
  // "Pasadena TX" / "Harris County Texas": the state without a comma.
  const split = splitTrailingState(city, await loadStates());
  const splitGroup = split ? await findInState(split.state, split.city) : null;
  if (splitGroup) return { kind: "group", group: splitGroup };
  const choices = await nameChoices(city);
  if (choices) {
    const total = choices.choices.length + choices.more;
    return {
      kind: "choices",
      choices,
      message: ZIP_MESSAGES.pickPlace(city.trim(), total),
    };
  }
  const states = await statesWithName(city, active);
  for (const code of states) {
    const group = await findInState(code, city, states);
    if (group) return { kind: "group", group };
  }
  return notFound;
}

/** Resolve the search box text. Never throws: data errors become a message. */
export async function resolveMapQuery(
  raw: string,
  active: string | null,
): Promise<MapSearchResult> {
  const q = parseQuery(raw);
  try {
    switch (q.kind) {
      case "empty":
        return { kind: "error", message: ZIP_MESSAGES.empty };
      case "error":
        return { kind: "error", message: q.message };
      case "point":
        return { kind: "error", message: ZIP_MESSAGES.mapNoPoint };
      case "zip": {
        const { record, samePrefix } = await lookupZip(q.zip);
        if (record) return { kind: "zip", record };
        const near = closestZipNumber(q.zip, samePrefix);
        return {
          kind: "error",
          message: near
            ? ZIP_MESSAGES.notFoundSuggest(q.zip, near)
            : ZIP_MESSAGES.notFound(q.zip),
        };
      }
      case "city":
        return await resolveName(q.city, q.state, active);
    }
  } catch {
    return { kind: "error", message: DATA_ERROR };
  }
}

/**
 * A place's ZIP codes to pick from (county tool: it needs one ZIP): most
 * people first, then by ZIP; at most GROUP_ZIPS_SHOWN, plus how many were left out.
 */
export function groupZipChoices(group: ZipGroup): {
  zips: ZipRecord[];
  more: number;
} {
  const sorted = [...group.zips].sort(
    (a, b) => (b.pop ?? -1) - (a.pop ?? -1) || a.zip.localeCompare(b.zip),
  );
  return {
    zips: sorted.slice(0, GROUP_ZIPS_SHOWN),
    more: Math.max(0, sorted.length - GROUP_ZIPS_SHOWN),
  };
}
