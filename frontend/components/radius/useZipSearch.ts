"use client";

import { useDeferredValue, useMemo } from "react";
import { DATA_ERROR, OUTSIDE_DATA } from "@/lib/data/loaders";
import {
  toMiles,
  type LatLng,
  type Polygon,
  type Unit,
} from "@/lib/search/geo";
import {
  findZipsInRadius,
  type ZipHit,
  type ZipRecord,
} from "@/lib/search/inclusion";
import {
  filterByState,
  nearbyZips,
  splitByType,
} from "@/lib/search/search-view";
import { MAP_CONTEXT_EXTRA_MI, MAP_CONTEXT_FACTOR } from "@/lib/site";
import type { ToolState } from "@/lib/search/tool-state";
import { useShapes, useStatesNear, useZipList } from "./useSearchData";

export type SearchStatus = "idle" | "loading" | "ready" | "error";

/** A center with a map point. hit.centerIndex refers to this list. */
export type ResolvedCenter = {
  point: LatLng;
  /** Index of its field in the panel (keeps colors stable when a field is empty). */
  fieldIndex: number;
  /** The field text, e.g. "77002". */
  label: string;
};

/** One ring, smallest first. */
export type RingInfo = { value: number; miles: number; label: string };

export type ZipSearch = {
  status: SearchStatus;
  /** Why there are no results: a data error, or a point outside the US data. */
  message: string | null;
  centers: ResolvedCenter[];
  points: LatLng[];
  /** Field index per center when there are several, else null (ring colors). */
  colors: number[] | null;
  rings: RingInfo[];
  /** All hits before the state filter (for the filter's options). */
  allHits: ZipHit[];
  /** Hits after the state filter, and the same split by type. */
  hits: readonly ZipHit[];
  area: ZipHit[];
  po: ZipHit[];
  /** Nearby area ZIPs that are not hits (drawn grey on the map). */
  nearby: ZipRecord[];
  shapes: Map<string, Polygon[]> | null;
};

/**
 * Loads the state files around the centers and finds the ZIPs in the radius
 * (loading steps: useSearchData.ts). Centers and rings are compared by value
 * (JSON keys), so typing in a field never restarts the search; ring changes
 * are deferred so the slider stays smooth.
 */
/**
 * `mapInView`: the map is (near) on screen. Until then shapes are not loaded
 * unless the search mode needs them to count ZIPs.
 */
export function useZipSearch(s: ToolState, mapInView: boolean): ZipSearch {
  const centersKey = JSON.stringify(
    s.centers.flatMap((c, fieldIndex) =>
      c.point ? [{ point: c.point, fieldIndex, label: c.query.trim() }] : [],
    ),
  );
  const ringsKey = useDeferredValue(JSON.stringify([s.rings, s.unit]));
  const centers = useMemo<ResolvedCenter[]>(
    () => JSON.parse(centersKey),
    [centersKey],
  );
  const points = useMemo(() => centers.map((c) => c.point), [centers]);
  const colors = useMemo(
    () => (centers.length > 1 ? centers.map((c) => c.fieldIndex) : null),
    [centers],
  );
  const rings = useMemo<RingInfo[]>(() => {
    const [values, unit] = JSON.parse(ringsKey) as [number[], Unit];
    return [...values]
      .sort((a, b) => a - b)
      .map((value) => ({
        value,
        miles: toMiles(value, unit),
        label: `${value} ${unit}`,
      }));
  }, [ringsKey]);
  const ringsMiles = useMemo(() => rings.map((r) => r.miles), [rings]);
  const outer = ringsMiles[ringsMiles.length - 1] ?? 0;
  const contextMiles = outer * MAP_CONTEXT_FACTOR + MAP_CONTEXT_EXTRA_MI;

  // Any new input retries a load that failed.
  const retry = `${s.mode}#${centersKey}#${ringsKey}`;
  const needShapes = s.mode !== "center";
  const near = useStatesNear(points, contextMiles, retry);
  const zips = useZipList(near.codes, retry);
  const shapes = useShapes(near.codes, needShapes, retry, mapInView);
  const zipList = zips.value;
  const shapeMap = shapes.value;
  const outside = points.length > 0 && near.codes?.length === 0;
  const failed = near.failed || zips.failed || (needShapes && shapes.failed);
  const waiting = !outside && (!zipList || (needShapes && !shapeMap));

  const allHits = useMemo(
    () =>
      waiting || !zipList
        ? []
        : findZipsInRadius({
            zips: zipList,
            centers: points,
            ringsMiles,
            mode: s.mode,
            shapes: needShapes && shapeMap ? shapeMap : undefined,
          }),
    [waiting, zipList, points, ringsMiles, s.mode, needShapes, shapeMap],
  );
  const hits = useMemo(
    () => filterByState(allHits, s.stateFilter),
    [allHits, s.stateFilter],
  );
  const split = useMemo(() => splitByType(hits), [hits]);
  const nearby = useMemo(
    () => (zipList ? nearbyZips(zipList, hits, points, contextMiles) : []),
    [zipList, hits, points, contextMiles],
  );

  let status: SearchStatus = "ready";
  let message: string | null = outside ? OUTSIDE_DATA : null;
  if (!points.length) status = "idle";
  else if (failed) {
    status = "error";
    message = DATA_ERROR;
  } else if (waiting) status = "loading";

  return {
    status,
    message,
    centers,
    points,
    colors,
    rings,
    allHits,
    hits,
    area: split.area,
    po: split.po,
    nearby,
    shapes: shapeMap,
  };
}
