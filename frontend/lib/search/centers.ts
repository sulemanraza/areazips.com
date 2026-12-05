/**
 * Turn a center field ("77002", "Austin, TX", "29.75, -95.36") into a map point.
 * Uses lib/data/loaders.ts for lookups; error texts come from lib/us/zip-input.ts.
 */

import {
  DATA_ERROR,
  loadStateZips,
  loadStates,
  lookupZip,
} from "@/lib/data/loaders";
import { roundPoint, type LatLng } from "./geo";
import type { ZipRecord } from "./inclusion";
import { LAUNCH_CITIES } from "@/lib/us/locations";
import {
  ZIP_MESSAGES,
  closestZipNumber,
  normalizeName,
  parseQuery,
  splitTrailingState,
} from "@/lib/us/zip-input";

export type ResolvedCenter =
  { ok: true; point: LatLng } | { ok: false; message: string };

/**
 * City point = average of the ZIP locations with that city name
 * (area ZIPs only when there are any – PO Box points can be far away).
 */
export function cityPoint(zips: readonly ZipRecord[]): LatLng | null {
  const area = zips.filter((z) => z.type === "area");
  const use = area.length ? area : zips;
  if (!use.length) return null;
  const lat = use.reduce((s, z) => s + z.lat, 0) / use.length;
  const lng = use.reduce((s, z) => s + z.lng, 0) / use.length;
  return roundPoint({ lat, lng });
}

/** Lowercase state code for "TX", "tx" or "Texas"; null if unknown. */
export async function stateCodeFor(text: string): Promise<string | null> {
  const key = normalizeName(text);
  const states = await loadStates();
  const hit = states.find(
    (s) => s.code === key || normalizeName(s.name) === key,
  );
  return hit ? hit.code : null;
}

async function resolveZip(zip: string): Promise<ResolvedCenter> {
  const { record, samePrefix } = await lookupZip(zip);
  if (record) return { ok: true, point: record };
  const near = closestZipNumber(zip, samePrefix);
  return {
    ok: false,
    message: near
      ? ZIP_MESSAGES.notFoundSuggest(zip, near)
      : ZIP_MESSAGES.notFound(zip),
  };
}

/** Point of a city in one state (lowercase code), or null if the state has no such city. */
async function cityInState(city: string, code: string): Promise<LatLng | null> {
  const key = normalizeName(city);
  const zips = await loadStateZips(code);
  return cityPoint(zips.filter((z) => normalizeName(z.city) === key));
}

async function resolveCity(
  city: string,
  stateText: string | null,
): Promise<ResolvedCenter> {
  if (stateText) {
    const code = await stateCodeFor(stateText);
    const point = code ? await cityInState(city, code) : null;
    return point
      ? { ok: true, point }
      : { ok: false, message: ZIP_MESSAGES.textNotFound };
  }
  // "Austin TX" / "Austin Texas": the state without a comma.
  const split = splitTrailingState(city, await loadStates());
  const splitPoint = split ? await cityInState(split.city, split.state) : null;
  if (splitPoint) return { ok: true, point: splitPoint };
  // Without a state we only know our launch cities ("Houston" → TX).
  const key = normalizeName(city);
  const code = LAUNCH_CITIES.find((c) => normalizeName(c.name) === key)?.state;
  if (!code) return { ok: false, message: ZIP_MESSAGES.needState(city) };
  const point = await cityInState(city, code);
  return point
    ? { ok: true, point }
    : { ok: false, message: ZIP_MESSAGES.textNotFound };
}

/** Resolve one center field. Never throws: data errors become a message. */
export async function resolveCenter(raw: string): Promise<ResolvedCenter> {
  const q = parseQuery(raw);
  try {
    switch (q.kind) {
      case "empty":
        return { ok: false, message: ZIP_MESSAGES.empty };
      case "error":
        return { ok: false, message: q.message };
      case "point":
        return {
          ok: true,
          point: { lat: q.lat, lng: q.lng },
        };
      case "zip":
        return await resolveZip(q.zip);
      case "city":
        return await resolveCity(q.city, q.state);
    }
  } catch {
    return { ok: false, message: DATA_ERROR };
  }
}
