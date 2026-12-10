/**
 * One end of a distance: a ZIP code, or a city / county (its middle = average of
 * its area ZIP locations). Uses the ZIP map's search, so "Pasadena" without a
 * state works through the name index.
 */

import { cityPoint } from "./centers";
import type { LatLng } from "./geo";
import type { ZipRecord } from "./inclusion";
import { resolveMapQuery, type NameChoices, type ZipGroup } from "./map-search";

export type Place = {
  /** "77002" or "Pasadena, TX". */
  label: string;
  point: LatLng;
  /** The ZIP, when a ZIP was given. */
  record: ZipRecord | null;
  /** The city / county, when a name was given. */
  group: ZipGroup | null;
};

export type PlaceResult =
  | { ok: true; place: Place }
  /** `choices`: a name in several states – the "Did you mean" list. */
  | { ok: false; message: string; choices?: NameChoices };

/** Resolve a "From" / "To" field. Never throws. */
export async function resolvePlace(raw: string): Promise<PlaceResult> {
  const r = await resolveMapQuery(raw, null);
  if (r.kind === "error") return { ok: false, message: r.message };
  if (r.kind === "choices")
    return { ok: false, message: r.message, choices: r.choices };
  if (r.kind === "zip") {
    const z = r.record;
    return {
      ok: true,
      place: { label: z.zip, point: z, record: z, group: null },
    };
  }
  const point = cityPoint(r.group.zips);
  if (!point)
    return { ok: false, message: "No ZIP code location for that place." };
  return {
    ok: true,
    place: { label: r.group.name, point, record: null, group: r.group },
  };
}
