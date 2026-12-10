/**
 * Turn a center field ("77002", "Austin, TX", "29.75, -95.36") into a map point.
 * Uses lib/data/loaders.ts for lookups; error texts come from lib/us/zip-input.ts.
 */

import { DATA_ERROR, lookupZip } from "@/lib/data/loaders";
import { roundPoint, type LatLng } from "./geo";
import type { ZipRecord } from "./inclusion";
import { resolveName, type NameChoices } from "./map-search";
import { ZIP_MESSAGES, closestZipNumber, parseQuery } from "@/lib/us/zip-input";

export type ResolvedCenter =
  | { ok: true; point: LatLng }
  /** `choices`: a name in several states – the "Did you mean" list. */
  | { ok: false; message: string; choices?: NameChoices };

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

/**
 * A place name, with or without its state: the same lookup as every tool
 * (city first, then county, so a "Did you mean" pick like "Harris County, GA"
 * resolves too); a name in several states gives the list (GUI audit A).
 */
async function resolveCity(
  city: string,
  stateText: string | null,
): Promise<ResolvedCenter> {
  const r = await resolveName(city, stateText, null);
  if (r.kind === "choices")
    return { ok: false, message: r.message, choices: r.choices };
  const point = r.kind === "group" ? cityPoint(r.group.zips) : null;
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
