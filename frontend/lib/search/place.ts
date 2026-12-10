/**
 * One end of a distance: a ZIP code, or a city / county (its middle = average of
 * its area ZIP locations). Uses the ZIP map's search, so "Pasadena" without a
 * state works through the name index.
 */

import { cityPoint } from "./centers";
import type { LatLng } from "./geo";
import type { ZipRecord } from "./inclusion";
import { resolveMapQuery, type ZipGroup } from "./map-search";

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
  { ok: true; place: Place } | { ok: false; message: string };

/** Resolve a "From" / "To" field. Never throws. */
export async function resolvePlace(raw: string): Promise<PlaceResult> {
  const r = await resolveMapQuery(raw, null);
  if (r.kind === "error") return { ok: false, message: r.message };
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

/** How many other states the "Also in" hint names before "…". */
const OTHER_STATES_SHOWN = 5;

/**
 * A name without its state ("Springfield") that exists in several states was
 * matched to one of them: the label to write back into the field
 * ("Springfield, MO") and a hint naming the others. Null when the field
 * already says exactly that place, or the name is in one state only.
 */
export function ambiguousPick(
  raw: string,
  place: Place,
): { label: string; note: string } | null {
  const others = place.group?.others ?? [];
  if (!others.length) return null;
  if (raw.trim().toLowerCase() === place.label.toLowerCase()) return null;
  const shown = others.slice(0, OTHER_STATES_SHOWN).map((s) => s.toUpperCase());
  const more = others.length > OTHER_STATES_SHOWN ? " …" : "";
  return {
    label: place.label,
    note: `Also in ${shown.join(", ")}${more} – add the state to pick another.`,
  };
}
