/**
 * MapLibre sources, layers and icons for the street map, styled like the SVG map
 * (same tokens, PO Box squares, pins, ring labels, ZIP labels, hover outline).
 * Only imported by StreetMap.tsx, so MapLibre stays out of the first load.
 */

import type { ExpressionSpecification, Map as MapLibreMap } from "maplibre-gl";
import { STREET_SOURCES, type StreetMapData } from "@/lib/street-map-data";

/** Same sizes as MapLayers.tsx (PO square half size 4.5 px, pin path). */
const PO_HALF_PX = 4.5;
const PIN_PATH = "M0 0 L-9 -14 A11 11 0 1 1 9 -14 Z";
/** Icons are drawn at 2× for sharp edges on high-DPI screens. */
const ICON_RATIO = 2;
/** Fonts on the OpenFreeMap glyph server (both styles). */
const LABEL_FONT = ["Noto Sans Bold"];
/**
 * ZIP labels appear from this zoom on – about where the SVG map starts showing
 * them (LABEL_MAX_SCALE 0.75 map units per px ≈ MapLibre zoom 9.7 at 30° N).
 */
const LABEL_MIN_ZOOM = 9.5;

type Palette = ReturnType<typeof palette>;

/** Colors from the design tokens of the current theme. */
export function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    slots: Array.from({ length: 10 }, (_, i) => v(`--c${i + 1}`)),
    excluded: v("--map-excluded"),
    zipLine: v("--map-zip-line"),
    pobox: v("--map-pobox"),
    label: v("--map-label"),
    halo: v("--surface-raised"),
    ink: v("--ink"),
    brand: v("--brand-mark"),
    pinDot: v("--pin-dot"),
  };
}

function bySlot(pal: Palette): ExpressionSpecification {
  // MapLibre's "match" type is too strict for a list built in code.
  return [
    "match",
    ["get", "slot"],
    ...pal.slots.flatMap((c, i) => [i + 1, c]),
    pal.slots[0],
  ] as unknown as ExpressionSpecification;
}

function drawIcon(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = w * ICON_RATIO;
  canvas.height = h * ICON_RATIO;
  const ctx = canvas.getContext("2d")!; // 2D canvas always exists in browsers that run MapLibre
  ctx.scale(ICON_RATIO, ICON_RATIO);
  paint(ctx);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/** PO Box square (SVG: rect, 1.5 px white edge). */
function square(fill: string, edge: string): ImageData {
  const size = 2 * PO_HALF_PX + 3;
  return drawIcon(size, size, (ctx) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.fillRect(1.5, 1.5, 2 * PO_HALF_PX, 2 * PO_HALF_PX);
    ctx.strokeRect(1.5, 1.5, 2 * PO_HALF_PX, 2 * PO_HALF_PX);
  });
}

/** Center pin (same path and circles as the SVG pin), tip at the bottom middle. */
function pin(color: string, dot: string): ImageData {
  return drawIcon(24, 34, (ctx) => {
    ctx.translate(12, 32);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const body = new Path2D(PIN_PATH);
    ctx.fill(body);
    ctx.stroke(body);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -20, 6.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(0, -20, 3.5, 0, 2 * Math.PI);
    ctx.fill();
  });
}

function addImages(map: MapLibreMap, pal: Palette) {
  const opts = { pixelRatio: ICON_RATIO };
  map.addImage("az-po", square(pal.pobox, pal.halo), opts);
  map.addImage("az-po-off", square(pal.excluded, pal.zipLine), opts);
  map.addImage("az-pin-0", pin(pal.brand, pal.pinDot), opts);
  pal.slots.forEach((c, i) =>
    map.addImage(`az-pin-${i + 1}`, pin(c, pal.pinDot), opts),
  );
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
    });
  }
  const off = ["get", "off"] as ExpressionSpecification;
  const color = bySlot(pal);
  const fill: ExpressionSpecification = ["case", off, pal.excluded, color];
  const edge: ExpressionSpecification = ["case", off, pal.zipLine, color];
  const hover: ExpressionSpecification = [
    "boolean",
    ["feature-state", "hl"],
    false,
  ];
  map.addLayer({
    id: "zip-fill",
    type: "fill",
    source: "shapes",
    paint: {
      "fill-color": fill,
      "fill-opacity": ["case", off, 0.75, ["get", "mix"]],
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
  addRingsAndMarkers(map, pal, color, off);
  addLabels(map, pal, color);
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
  });
  map.addLayer({
    id: "centers",
    type: "symbol",
    source: "centers",
    layout: {
      "icon-image": ["concat", "az-pin-", ["to-string", ["get", "slot"]]],
      "icon-anchor": "bottom",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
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
      "text-size": 11,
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
      "text-size": 12,
      "text-anchor": "bottom",
      "text-offset": [0, -0.3],
      "text-allow-overlap": true,
    },
    paint: { "text-color": color, ...halo },
  });
}

/** Layers a ZIP can be hovered / clicked on. */
export const ZIP_LAYERS = ["zip-fill", "zip-pts", "po-sq"] as const;
