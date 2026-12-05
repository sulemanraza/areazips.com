"use client";

import { useEffect, useState } from "react";
import {
  detailPrefixesInView,
  loadDetailForPrefixes,
  loadDetailIndex,
} from "@/lib/data";
import type { Polygon } from "@/lib/geo";
import { DETAIL_MAX_KB, DETAIL_MIN_ZOOM } from "@/lib/site";
import type { MapView } from "@/lib/map-view";

type Detail = { shapes: Map<string, Polygon[]>; prefixes: Set<string> };

/**
 * Full-detail ZIP shapes for the street map view, once zoomed in to
 * DETAIL_MIN_ZOOM. Only the ZIP3 files in view are loaded (each file once);
 * a view whose files add up to more than DETAIL_MAX_KB keeps the light shapes.
 * Returns null while zoomed out, so the overview stays light and fast.
 */
export function useDetailShapes(view: MapView | null) {
  const [detail, setDetail] = useState<Detail>(() => ({
    shapes: new Map(),
    prefixes: new Set(),
  }));
  const zoomedIn = view !== null && view.zoom >= DETAIL_MIN_ZOOM;

  useEffect(() => {
    if (!view || view.zoom < DETAIL_MIN_ZOOM) return;
    let stale = false;
    (async () => {
      const index = await loadDetailIndex();
      const wanted = detailPrefixesInView(index, view.bbox, DETAIL_MAX_KB);
      const missing = wanted?.filter((p) => !detail.prefixes.has(p)) ?? [];
      if (!missing.length) return;
      const shapes = await loadDetailForPrefixes(missing);
      if (stale) return;
      setDetail((d) => ({
        shapes: new Map([...d.shapes, ...shapes]),
        prefixes: new Set([...d.prefixes, ...missing]),
      }));
    })().catch(() => {
      // Detail is optional: on a failed load the light shapes stay in use.
    });
    return () => {
      stale = true;
    };
  }, [view, detail.prefixes]);

  return {
    shapes: zoomedIn ? detail.shapes : null,
    files: zoomedIn ? detail.prefixes.size : 0,
  };
}
