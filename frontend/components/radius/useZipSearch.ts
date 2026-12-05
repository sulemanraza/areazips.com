"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  DATA_ERROR,
  loadShapesForStates,
  loadZipsForStates,
  statesNear,
} from "@/lib/data";
import { toMiles, type LatLng, type Polygon, type Unit } from "@/lib/geo";
import { findZipsInRadius, type ZipHit, type ZipRecord } from "@/lib/inclusion";
import { filterByState, nearbyZips, splitByType } from "@/lib/search-view";
import {
  IDLE_FALLBACK_MS,
  IDLE_TIMEOUT_MS,
  MAP_CONTEXT_EXTRA_MI,
  MAP_CONTEXT_FACTOR,
  MAP_SHAPE_MAX_STATES,
} from "@/lib/site";
import type { ToolState } from "@/lib/tool-state";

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

/** Wait for an idle moment so drawing shapes never blocks typing or scrolling. */
function whenIdle(fn: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: IDLE_TIMEOUT_MS });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, IDLE_FALLBACK_MS);
  return () => window.clearTimeout(id);
}

/**
 * Run an async load whenever `key` changes; answers that arrive after the key
 * changed again are dropped. `load` = null means nothing to load.
 */
function useLoad<T>(
  key: string,
  load: (() => Promise<T>) | null,
  onDone: (value: T) => void,
  onError: () => void,
  idle = false,
) {
  useEffect(() => {
    if (!load) return;
    let live = true;
    const run = () =>
      load()
        .then((v) => live && onDone(v))
        .catch(() => live && onError());
    const cancel = idle ? whenIdle(run) : (run(), () => {});
    return () => {
      live = false;
      cancel();
    };
    // `key` describes everything `load` reads; the callbacks only set state.
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * Loads the state files around the centers and finds the ZIPs in the radius.
 * Boundary shapes are needed to count ZIPs only in "any part" / "entire" mode;
 * in "center" mode they load later, in idle time, just to draw the map.
 * Centers and rings are compared by value (JSON keys), so typing in a field
 * never restarts the search; ring changes are deferred so the slider stays smooth.
 */
export function useZipSearch(s: ToolState): ZipSearch {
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

  const [codesKey, setCodesKey] = useState("");
  const [zips, setZips] = useState<{ key: string; value: ZipRecord[] }>();
  const [shapes, setShapes] = useState<{
    key: string;
    value: Map<string, Polygon[]>;
  }>();
  const [error, setError] = useState<string | null>(null);
  const fail = () => setError(DATA_ERROR);

  // 1. Which state files cover the circles (+ map context)? Same codes → no re-render.
  useLoad(
    `${centersKey}#${contextMiles}`,
    points.length ? () => statesNear(points, contextMiles) : null,
    (found) => setCodesKey(found.join(",")),
    fail,
  );
  const codes = useMemo(
    () => (codesKey ? codesKey.split(",") : []),
    [codesKey],
  );

  // 2. Those states' ZIP lists.
  useLoad(
    codesKey,
    codes.length ? () => loadZipsForStates(codes) : null,
    (value) => {
      setError(null);
      setZips({ key: codesKey, value });
    },
    fail,
  );

  // 3. Shapes: right away for any/entire, in idle time (map only) otherwise.
  const needShapes = s.mode !== "center";
  const drawShapes = codes.length <= MAP_SHAPE_MAX_STATES;
  useLoad(
    `${codesKey}#${needShapes}#${drawShapes}`,
    codes.length && (needShapes || drawShapes)
      ? () => loadShapesForStates(codes)
      : null,
    (value) => setShapes({ key: codesKey, value }),
    () => needShapes && fail(),
    !needShapes,
  );

  const zipList = zips?.key === codesKey ? zips.value : null;
  const shapeMap = shapes?.key === codesKey ? shapes.value : null;
  const waiting = !zipList || (needShapes && !shapeMap);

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
  if (error) status = "error";
  else if (!points.length) status = "idle";
  else if (waiting) status = "loading";

  return {
    status,
    message: error,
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
