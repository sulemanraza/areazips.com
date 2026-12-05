"use client";

import { useEffect, useMemo, useState } from "react";
import {
  detailPrefixesInView,
  loadDetailForPrefixes,
  loadDetailIndex,
} from "@/lib/data/loaders";
import type { Polygon } from "@/lib/search/geo";
import { DETAIL_MAX_KB, DETAIL_MIN_ZOOM } from "@/lib/site";
import type { MapView } from "@/lib/map/map-view";

type Detail = { shapes: Map<string, Polygon[]>; prefixes: Set<string> };

/**
 * Shapes to draw for a map view (both maps): the light shapes, with full-detail
 * ZIP3 shapes on top once zoomed in to DETAIL_MIN_ZOOM. Only the files in view
 * are loaded (each once); a view whose files add up to more than DETAIL_MAX_KB
 * keeps the light shapes. Zoomed out, the light shapes are returned unchanged.
 */
export function useDetailShapes(
  view: MapView | null,
  base: ReadonlyMap<string, readonly Polygon[]> | null,
): { shapes: ReadonlyMap<string, readonly Polygon[]> | null; files: number } {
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

  const merged = useMemo(
    () =>
      zoomedIn && detail.shapes.size
        ? new Map<string, readonly Polygon[]>([
            ...(base ?? []),
            ...detail.shapes,
          ])
        : base,
    [zoomedIn, base, detail.shapes],
  );
  return { shapes: merged, files: zoomedIn ? detail.prefixes.size : 0 };
}
