/**
 * Street map layers of the distance tool: dashed lines with their label, the
 * numbered markers of bulk lines (line number at the "To" ZIP) and the hovered
 * line. Looks like the SVG map (LineMarkers.tsx). Only imported by streetLayers /
 * StreetMap, so MapLibre stays out of the first load.
 */

import type {
  ExpressionSpecification,
  Map as MapLibreMap,
  SymbolLayerSpecification,
} from "maplibre-gl";
import {
  LINE_MARKER_H,
  LINE_MARKER_PAD,
  LINE_MARKER_PX,
  RING_LABEL_PX,
} from "@/lib/map/map-style";
import { drawIcon, ICON_RATIO, LABEL_FONT } from "./streetDraw";
import type { Palette } from "./streetLayers";

/** Rounded pill, stretched around the number (icon-text-fit). */
function pill(fill: string, edge: string): ImageData {
  const h = LINE_MARKER_H;
  return drawIcon(h, h, (ctx) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(h / 2, h / 2, h / 2 - 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  });
}

/** Marker images: normal (white, brand edge) and hovered (dark). */
export function lineMarkerImages(map: MapLibreMap, pal: Palette) {
  const h = LINE_MARKER_H;
  // Only the middle stretches, so the round ends keep their shape.
  const opts = {
    pixelRatio: ICON_RATIO,
    stretchX: [[(h / 2 - 1) * ICON_RATIO, (h / 2 + 1) * ICON_RATIO]] as [
      number,
      number,
    ][],
    content: [0, 0, h * ICON_RATIO, h * ICON_RATIO] as [
      number,
      number,
      number,
      number,
    ],
  };
  map.addImage("az-lmark", pill(pal.halo, pal.line), opts);
  map.addImage("az-lmark-hl", pill(pal.ink, pal.halo), opts);
  map.addImage("az-lmark-grp", pill(pal.line, pal.halo), opts);
}

/** Distance lines (dashed, brand color) with their label in the middle, and the hovered line. */
export function addLines(map: MapLibreMap, pal: Palette) {
  map.addLayer({
    id: "dlines",
    type: "line",
    source: "lines",
    layout: { "line-cap": "round" },
    paint: {
      "line-color": pal.line,
      "line-width": 3,
      "line-dasharray": [2, 1.6],
    },
  });
  map.addLayer({
    id: "dlines-hl",
    type: "line",
    source: "lines",
    filter: lineIs(null),
    layout: { "line-cap": "round" },
    paint: { "line-color": pal.ink, "line-width": 5 },
  });
  map.addLayer({
    id: "dline-labels",
    type: "symbol",
    source: "lineLabels",
    layout: {
      "text-field": ["get", "label"],
      "text-font": LABEL_FONT,
      "text-size": RING_LABEL_PX,
      "text-anchor": "bottom",
      "text-offset": [0, -0.4],
      "text-allow-overlap": true,
    },
    paint: {
      "text-color": pal.line,
      "text-halo-color": pal.halo,
      "text-halo-width": 2,
    },
  });
}

/**
 * Source options of the markers: MapLibre groups markers closer than the
 * radius (px) into one, keeping the lowest and highest line number of the
 * group for its label ("1–4"); zooming in splits them, like the SVG map.
 */
export const LINE_MARKER_CLUSTER = {
  cluster: true,
  clusterRadius: 34,
  clusterMaxZoom: 16,
  clusterProperties: {
    min: ["min", ["get", "n"]],
    max: ["max", ["get", "n"]],
    // With min and max, the sum gives the middle number of a 3-line group.
    sum: ["+", ["get", "n"]],
  },
} as const;

const MIN: ExpressionSpecification = ["to-string", ["get", "min"]];
const MAX: ExpressionSpecification = ["to-string", ["get", "max"]];
const COUNT: ExpressionSpecification = ["get", "point_count"];
const MID: ExpressionSpecification = [
  "to-string",
  ["-", ["get", "sum"], ["+", ["get", "min"], ["get", "max"]]],
];

/** "1–4", "1, 4", "2, 5, 9" or "1–9 (5)": the same as groupLabel. */
const GROUP_LABEL: ExpressionSpecification = [
  "case",
  ["==", COUNT, ["+", ["-", ["get", "max"], ["get", "min"]], 1]],
  ["concat", MIN, "–", MAX],
  ["==", COUNT, 2],
  ["concat", MIN, ", ", MAX],
  ["==", COUNT, 3],
  ["concat", MIN, ", ", MID, ", ", MAX],
  ["concat", MIN, "–", MAX, " (", ["to-string", COUNT], ")"],
];

const markerLayout: SymbolLayerSpecification["layout"] = {
  "text-field": ["case", ["has", "point_count"], GROUP_LABEL, ["get", "label"]],
  "text-font": LABEL_FONT,
  "text-size": LINE_MARKER_PX,
  "icon-text-fit": "both",
  "icon-text-fit-padding": [2, LINE_MARKER_PAD, 2, LINE_MARKER_PAD],
};

/**
 * Numbered markers on top of everything. MapLibre's symbol collision hides
 * the ones that would overlap (lower line numbers first), so 1,000 lines stay
 * readable; zooming in shows more. The hovered line's marker always shows.
 */
export function addLineMarkers(map: MapLibreMap, pal: Palette) {
  map.addLayer({
    id: "line-markers",
    type: "symbol",
    source: "lineMarkers",
    layout: {
      ...markerLayout,
      "icon-image": [
        "case",
        ["has", "point_count"],
        "az-lmark-grp",
        "az-lmark",
      ],
      "symbol-sort-key": ["coalesce", ["get", "min"], ["get", "n"]],
    },
    paint: {
      "text-color": ["case", ["has", "point_count"], pal.halo, pal.brandInk],
    },
  });
  map.addLayer({
    id: "line-markers-hl",
    type: "symbol",
    source: "lineMarkerPts",
    filter: lineIs(null),
    layout: {
      ...markerLayout,
      "icon-image": "az-lmark-hl",
      // Drawn over the normal marker, never pushing other numbers away.
      "icon-allow-overlap": true,
      "text-allow-overlap": true,
      "icon-ignore-placement": true,
      "text-ignore-placement": true,
    },
    paint: { "text-color": pal.halo },
  });
}

/** Filter for one line number (null = none). */
function lineIs(n: number | null): ExpressionSpecification {
  return ["==", ["get", "n"], n ?? -1];
}

/** Draw line `n` thicker with its marker on top (null clears it). */
export function setLineHighlight(map: MapLibreMap, n: number | null) {
  for (const id of ["dlines-hl", "line-markers-hl"])
    if (map.getLayer(id)) map.setFilter(id, lineIs(n));
}

/** Layer whose markers report a hovered line. */
export const LINE_MARKER_LAYER = "line-markers";
