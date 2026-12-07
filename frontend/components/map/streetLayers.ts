/**
 * MapLibre sources, layers and icons for the street map, styled like the SVG map
 * (same paint tokens, PO Box squares, pins, ring labels, ZIP labels, hover and
 * selected outlines, region outlines). Only imported by StreetMap.tsx, so
 * MapLibre stays out of the first load.
 */

import { cssVars } from "@/lib/ui/browser-prefs";
import type { ExpressionSpecification, Map as MapLibreMap } from "maplibre-gl";
import {
  LABEL_MIN_ZOOM,
  RING_LABEL_PX,
  ZIP_LABEL_PX,
} from "@/lib/map/map-style";
import { STREET_SOURCES, type StreetMapData } from "@/lib/map/street-map-data";
import { PAINTS, STREET_MAX_FILL } from "@/lib/map/map-paint";
import { LABEL_FONT } from "./streetDraw";
import { addLineMarkers, addLines, LINE_MARKER_CLUSTER } from "./streetLines";
import { addImages } from "./streetImages";

export type Palette = ReturnType<typeof palette>;

/** Colors from the design tokens of the current theme. */
export function palette() {
  const v = cssVars();
  return {
    /** token -> [fill color, fill strength, border color] */
    paints: Object.entries(PAINTS).map(
      ([token, p]) =>
        [
          token,
          v(p.color),
          Math.min(p.mix, STREET_MAX_FILL),
          p.edge === "hit" ? v(p.color) : v("--map-zip-line"),
        ] as const,
    ),
    excluded: v("--map-excluded"),
    zipLine: v("--map-zip-line"),
    pobox: v("--map-pobox"),
    label: v("--map-label"),
    halo: v("--surface-raised"),
    ink: v("--ink"),
    brand: v("--brand-mark"),
    pinDot: v("--pin-dot"),
    selected: v("--amber"),
    line: v("--brand"),
    brandInk: v("--brand-ink"),
    outline: v("--line-strong"),
  };
}

/** Value per paint token: 1 = fill color, 2 = fill strength, 3 = border color. */
function byPaint(pal: Palette, part: 1 | 2 | 3): ExpressionSpecification {
  // MapLibre's "match" type is too strict for a list built in code.
  return [
    "match",
    ["get", "paint"],
    ...pal.paints.flatMap((p) => [p[0], p[part]]),
    pal.paints[0][part],
  ] as unknown as ExpressionSpecification;
}

/** Add every source, icon and layer for the search (again after a style change). */
export function addOverlay(map: MapLibreMap, data: StreetMapData) {
  const pal = palette();
  addImages(map, pal);
  for (const id of STREET_SOURCES) {
    map.addSource(id, {
      type: "geojson",
      data: data[id] as GeoJSON.GeoJSON,
      // ZIP code as feature id: hover outline via feature-state (no re-render).
      ...(id === "shapes" || id === "points" ? { promoteId: "zip" } : {}),
      ...(id === "lineMarkers" ? LINE_MARKER_CLUSTER : {}),
    });
  }
  const off = ["get", "off"] as ExpressionSpecification;
  const color = byPaint(pal, 1);
  const fill: ExpressionSpecification = ["case", off, pal.excluded, color];
  const edge: ExpressionSpecification = [
    "case",
    off,
    pal.zipLine,
    byPaint(pal, 3),
  ];
  const hover: ExpressionSpecification = [
    "boolean",
    ["feature-state", "hl"],
    false,
  ];
  addOutlines(map, pal);
  map.addLayer({
    id: "zip-fill",
    type: "fill",
    source: "shapes",
    paint: {
      "fill-color": fill,
      "fill-opacity": ["case", off, 0.75, byPaint(pal, 2)],
    },
  });
  map.addLayer({
    id: "zip-line",
    type: "line",
    source: "shapes",
    paint: { "line-color": edge, "line-width": 1 },
  });
  map.addLayer({
    id: "zip-hl",
    type: "line",
    source: "shapes",
    paint: {
      "line-color": pal.ink,
      "line-width": 3,
      "line-opacity": ["case", hover, 1, 0],
    },
  });
  addSelected(map, pal);
  addLines(map, pal);
  addRingsAndMarkers(map, pal, color, off);
  addLabels(map, pal, color);
  addLineMarkers(map, pal);
}

/** Region borders (states) and grey context ZIPs: lines only, so streets stay visible. */
function addOutlines(map: MapLibreMap, pal: Palette) {
  map.addLayer({
    id: "outlines",
    type: "line",
    source: "outlines",
    paint: { "line-color": pal.outline, "line-width": 1.5 },
  });
  map.addLayer({
    id: "context",
    type: "line",
    source: "context",
    paint: { "line-color": pal.zipLine, "line-width": 1 },
  });
}

/** The selected ZIP: yellow outline with a light halo (filter set by setSelected). */
function addSelected(map: MapLibreMap, pal: Palette) {
  const none: ExpressionSpecification = ["==", ["get", "zip"], ""];
  map.addLayer({
    id: "zip-sel-halo",
    type: "line",
    source: "shapes",
    filter: none,
    paint: { "line-color": pal.halo, "line-width": 7 },
  });
  map.addLayer({
    id: "zip-sel",
    type: "line",
    source: "shapes",
    filter: none,
    paint: { "line-color": pal.selected, "line-width": 3.5 },
  });
}

/** Outline the selected ZIP (shape or PO Box square); null clears it. */
export function setSelected(map: MapLibreMap, zip: string | null) {
  const match: ExpressionSpecification = ["==", ["get", "zip"], zip ?? ""];
  for (const id of ["zip-sel-halo", "zip-sel"]) map.setFilter(id, match);
  map.setLayoutProperty("po-sq", "icon-image", [
    "case",
    ["get", "off"],
    "az-po-off",
    match,
    "az-po-sel",
    "az-po",
  ]);
}

function addRingsAndMarkers(
  map: MapLibreMap,
  pal: Palette,
  color: ExpressionSpecification,
  off: ExpressionSpecification,
) {
  map.addLayer({
    id: "rings",
    type: "line",
    source: "rings",
    paint: { "line-color": color, "line-width": 2 },
  });
  map.addLayer({
    id: "zip-pts",
    type: "circle",
    source: "points",
    filter: ["!", ["get", "po"]],
    paint: {
      "circle-radius": 4,
      "circle-color": ["case", off, pal.excluded, color],
      "circle-stroke-color": pal.halo,
      "circle-stroke-width": 1.5,
    },
  });
  map.addLayer({
    id: "po-sq",
    type: "symbol",
    source: "points",
    filter: ["get", "po"],
    layout: {
      "icon-image": ["case", off, "az-po-off", "az-po"],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
    // Under a center pin or its label: hidden (components/map/streetPins.ts).
    paint: {
      "icon-opacity": [
        "case",
        ["boolean", ["feature-state", "under"], false],
        0,
        1,
      ],
    },
  });
  map.addLayer({
    id: "centers",
    type: "symbol",
    source: "centers",
    layout: {
      "icon-image": ["concat", "az-pin-", ["get", "paint"]],
      "icon-anchor": "bottom",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
      // The pin's ZIP (distance tool) above it, like the SVG map.
      "text-field": ["get", "label"],
      "text-font": LABEL_FONT,
      "text-size": RING_LABEL_PX,
      "text-anchor": "bottom",
      "text-offset": [0, -2.9],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": pal.ink,
      "text-halo-color": pal.halo,
      "text-halo-width": 2,
    },
  });
}

/**
 * ZIP labels, then ring labels on top. MapLibre places symbols of higher layers
 * first, so a ring label always wins and ZIP labels under it are hidden.
 */
function addLabels(
  map: MapLibreMap,
  pal: Palette,
  color: ExpressionSpecification,
) {
  const halo = { "text-halo-color": pal.halo, "text-halo-width": 2 };
  map.addLayer({
    id: "zip-labels",
    type: "symbol",
    source: "labels",
    minzoom: LABEL_MIN_ZOOM,
    layout: {
      "text-field": ["get", "zip"],
      "text-font": LABEL_FONT,
      "text-size": ZIP_LABEL_PX,
      "symbol-sort-key": ["get", "sort"],
      "text-padding": 2,
    },
    paint: { "text-color": pal.label, ...halo },
  });
  map.addLayer({
    id: "ring-labels",
    type: "symbol",
    source: "ringLabels",
    layout: {
      "text-field": ["get", "label"],
      "text-font": LABEL_FONT,
      "text-size": RING_LABEL_PX,
      "text-anchor": "bottom",
      "text-offset": [0, -0.3],
      "text-allow-overlap": true,
    },
    paint: { "text-color": color, ...halo },
  });
}

/** Layers a ZIP can be hovered / clicked on. */
export const ZIP_LAYERS = ["zip-fill", "zip-pts", "po-sq"] as const;
