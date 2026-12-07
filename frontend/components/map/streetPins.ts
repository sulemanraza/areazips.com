"use client";

// Street map: PO Box squares under a center pin or its label are hidden (feature
// state "under"), the same rule as the SVG map (lib/map/pin-clear.ts).
import type { Map as MapLibreMap } from "maplibre-gl";
import type { StreetMapData } from "@/lib/map/street-map-data";
import { PO_HALF_PX } from "@/lib/map/map-style";
import { zipsUnderPins } from "@/lib/map/pin-clear";

/** Point features of the street map data ([lng, lat] + properties). */
type PointFeature = {
  properties: Record<string, string | number | boolean>;
  geometry: unknown;
};

const NONE: ReadonlySet<string> = new Set();
/** PO ZIPs hidden now, per map (to clear them when they are free again). */
const hiddenNow = new WeakMap<MapLibreMap, ReadonlySet<string>>();

/** New sources (style reload, theme switch) carry no feature state: start over. */
export function forgetPoUnderPins(map: MapLibreMap) {
  hiddenNow.delete(map);
  map.getContainer().closest(".street-map")?.setAttribute("data-po-under", "");
}

/** Recompute which PO squares sit under a pin (after a move or new data). */
export function hidePoUnderPins(map: MapLibreMap, data: StreetMapData) {
  if (!map.getSource("points")) return;
  const before = hiddenNow.get(map) ?? NONE;
  // No pins (most views): nothing to project, only clear what was hidden.
  if (!data.centers.features.length && !before.size) return;
  // Both sources hold Point geometries (lib/map/street-map-data.ts).
  const at = (f: PointFeature) => {
    const { x, y } = map.project(
      (f.geometry as { coordinates: [number, number] }).coordinates,
    );
    return { x, y };
  };
  const pins = (data.centers.features as PointFeature[]).map((f) => ({
    ...at(f),
    label: String(f.properties.label ?? ""),
  }));
  const po = (data.points.features as PointFeature[])
    .filter((f) => f.properties.po)
    .map((f) => ({ zip: String(f.properties.zip), ...at(f) }));
  const next = zipsUnderPins(po, pins, PO_HALF_PX);
  const set = (zip: string, under: boolean) =>
    map.setFeatureState({ source: "points", id: zip }, { under });
  for (const zip of before) if (!next.has(zip)) set(zip, false);
  for (const zip of next) if (!before.has(zip)) set(zip, true);
  hiddenNow.set(map, next);
  // Same check as the SVG map's .po.under, readable by the tests.
  map
    .getContainer()
    .closest(".street-map")
    ?.setAttribute("data-po-under", [...next].sort().join(" "));
}
