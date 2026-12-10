/**
 * Reading what people type into ZIP / city fields (rules: resources/docs/UX-RULES.md §1).
 * Same behavior in every tool. Pure functions: no data lookups here.
 */

import { BULK_LIMIT } from "@/lib/site";

export const ZIP_MESSAGES = {
  empty: "Enter a ZIP code or city.",
  fourDigits: (digits: string) =>
    `ZIP codes have 5 digits. Did you mean 0${digits}?`,
  tooShort: "ZIP codes have 5 digits.",
  tooLong: "ZIP codes have 5 digits – check for an extra number.",
  notFound: (zip: string) => `ZIP ${zip} was not found.`,
  notFoundSuggest: (zip: string, near: string) =>
    `ZIP ${zip} was not found. The closest ZIP code number we have is ${near}.`,
  textNotFound: "Not found. Try a ZIP code or a city like “Houston, TX”.",
  /** A bare name in several states: the "Did you mean" list follows (GUI audit A). */
  /** County tool: a place is not a ZIP – its ZIP codes follow to pick from. */
  pickZip: (place: string, zips: number) =>
    `${place} has ${zips} ZIP code${zips === 1 ? "" : "s"}. Pick one to see its county.`,
  pickPlace: (name: string, states: number) =>
    `“${name}” is in ${states} states. Pick one below or add the state.`,
  mapNotFound:
    "Not found. Try a ZIP code, a city like “Pasadena, TX” or a county like “Fort Bend County”.",
  mapNoPoint: "Type a ZIP code, a city or a county.",
} as const;

/** Longest text we read from a center field (ZIP+4 fits; long junk is cut). */
export const MAX_QUERY_LENGTH = 80;

export type ParsedQuery =
  | { kind: "empty" }
  | { kind: "zip"; zip: string }
  | { kind: "point"; lat: number; lng: number }
  | { kind: "city"; city: string; state: string | null }
  | { kind: "error"; message: string };

const ZIP_RE = /^(\d{5})(?:[-\s]?\d{4})?$/;
const LATLNG_RE = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

/**
 * Turn a center field into a ZIP, a "lat, lng" point, a "City, ST" query or an error.
 * ZIP+4 is cut to 5 digits; 4 digits gets the "Did you mean 0…?" hint.
 */
export function parseQuery(raw: string): ParsedQuery {
  const q = raw.trim().slice(0, MAX_QUERY_LENGTH);
  if (q === "") return { kind: "empty" };
  const zip = q.match(ZIP_RE);
  if (zip) return { kind: "zip", zip: zip[1] };
  if (/^\d+$/.test(q)) {
    if (q.length === 4)
      return { kind: "error", message: ZIP_MESSAGES.fourDigits(q) };
    if (q.length < 5) return { kind: "error", message: ZIP_MESSAGES.tooShort };
    return { kind: "error", message: ZIP_MESSAGES.tooLong };
  }
  const ll = q.match(LATLNG_RE);
  if (ll) {
    const lat = Number(ll[1]);
    const lng = Number(ll[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { kind: "point", lat, lng };
    }
  }
  return parseCity(q);
}

/** "Houston, TX" → { city: "Houston", state: "TX" }; "Houston" → state null. */
export function parseCity(q: string): ParsedQuery {
  const parts = q.split(",").map((s) => s.trim());
  const city = parts[0].replace(/\s+/g, " ");
  if (!/[a-z]/i.test(city)) {
    return { kind: "error", message: ZIP_MESSAGES.textNotFound };
  }
  const state = parts.length > 1 && parts[1] !== "" ? parts[1] : null;
  return { kind: "city", city, state };
}

/** Longest state name in words ("District of Columbia"). */
const MAX_STATE_WORDS = 3;

/**
 * "Austin TX" / "Austin Texas" (no comma) → city + state code, when the last
 * 1–3 words are a state code or name and a city is left. Null otherwise.
 */
export function splitTrailingState(
  text: string,
  states: readonly { code: string; name: string }[],
): { city: string; state: string } | null {
  const words = text.trim().split(/\s+/);
  for (let n = Math.min(MAX_STATE_WORDS, words.length - 1); n >= 1; n--) {
    const tail = normalizeName(words.slice(-n).join(" "));
    const hit = states.find(
      (s) => s.code === tail || normalizeName(s.name) === tail,
    );
    if (hit) return { city: words.slice(0, -n).join(" "), state: hit.code };
  }
  return null;
}

/** Same text, compared without case, accents, dots or extra spaces ("St. Louis" = "st louis"). */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type ZipList = {
  /** Unique 5-digit ZIPs in the order they first appear. */
  zips: string[];
  /** Pieces that are not a ZIP code (shown back to the user as plain text). */
  invalid: string[];
  /** True if the list had more than `limit` ZIPs and was cut. */
  truncated: boolean;
  /** ZIPs skipped because they were already in the list (said to the user). */
  duplicates: number;
};

/**
 * Read a pasted list: any separator (comma, space, semicolon, new line, tab),
 * ZIP+4 accepted, duplicates removed (and counted), at most `limit` ZIPs.
 */
export function parseZipList(text: string, limit = BULK_LIMIT): ZipList {
  const seen = new Set<string>();
  const zips: string[] = [];
  const invalid: string[] = [];
  let truncated = false;
  let duplicates = 0;
  for (const token of text.split(/[\s,;]+/)) {
    if (token === "") continue;
    const m = token.match(/^(\d{5})(?:-\d{4})?$/);
    if (!m) {
      if (invalid.length < limit) invalid.push(token.slice(0, 20));
      continue;
    }
    if (seen.has(m[1])) {
      duplicates++;
      continue;
    }
    if (zips.length >= limit) {
      truncated = true;
      continue;
    }
    seen.add(m[1]);
    zips.push(m[1]);
  }
  return { zips, invalid, truncated, duplicates };
}

/**
 * Numerically closest ZIP from a list (used for "not found" hints).
 * Returns null for an empty list.
 */
export function closestZipNumber(
  zip: string,
  candidates: readonly string[],
): string | null {
  const n = Number(zip);
  let best: string | null = null;
  let bestGap = Infinity;
  for (const c of candidates) {
    const gap = Math.abs(Number(c) - n);
    if (gap < bestGap) {
      best = c;
      bestGap = gap;
    }
  }
  return best;
}
