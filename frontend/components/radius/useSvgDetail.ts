"use client";

import { useMemo } from "react";
import type { Polygon } from "@/lib/geo";
import {
  svgMapView,
  type MapView,
  type Projection,
  type ViewBox,
} from "@/lib/map-view";
import { useDetailShapes } from "./useDetailShapes";

/** Rounding of the view key: the loader runs again only when the view really moved. */
const BBOX_DECIMALS = 2;

/**
 * Shapes for drawing the SVG map: the light per-state shapes, with detailed
 * ZIP3 shapes on top once zoomed in past DETAIL_MIN_ZOOM (same loader and
 * size limit as the street map). Counting ZIPs never uses these.
 */
export function useSvgDetail(
  view: ViewBox,
  scale: number,
  proj: Projection,
  shapes: ReadonlyMap<string, Polygon[]> | null,
) {
  const pxWidth = view[2] / scale;
  const raw = svgMapView(view, pxWidth, proj);
  // Stable key so the loader is not re-run on every animation frame.
  const key = JSON.stringify([
    Math.floor(raw.zoom * 2) / 2,
    raw.bbox.map((n) => Number(n.toFixed(BBOX_DECIMALS))),
  ]);
  const mapView = useMemo<MapView | null>(() => {
    const [zoom, bbox] = JSON.parse(key) as [number, MapView["bbox"]];
    return Number.isFinite(zoom) ? { zoom, bbox } : null;
  }, [key]);
  const detail = useDetailShapes(shapes ? mapView : null);
  const drawShapes = useMemo(
    () =>
      shapes && detail.shapes?.size
        ? new Map([...shapes, ...detail.shapes])
        : shapes,
    [shapes, detail.shapes],
  );
  return { drawShapes, files: detail.files, zoom: raw.zoom };
}
