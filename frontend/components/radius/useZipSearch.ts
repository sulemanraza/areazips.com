"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DATA_ERROR,
  loadStateShapes,
  loadStateZips,
  statesNear,
} from "@/lib/data";
import { distanceMiles, toMiles, type LatLng, type Polygon } from "@/lib/geo";
import { findZipsInRadius, type ZipHit, type ZipRecord } from "@/lib/inclusion";
import { MAP_CONTEXT_FACTOR, MAP_SHAPE_MAX_STATES } from "@/lib/site";
import type { ToolState } from "@/lib/tool-state";

export type SearchStatus = "idle" | "loading" | "ready" | "error";

export type ZipSearch = {
  status: SearchStatus;
  message: string | null;
  /** Resolved center points; hit.centerIndex refers to this list. */
  points: LatLng[];
  /** For each point, the index of its center field (keeps colors stable when a field is empty). */
  centerColors: number[];
  ringsMiles: number[];
  /** All hits before the state filter (for the filter's options). */
  allHits: ZipHit[];
  /** Hits after the state filter. */
  hits: ZipHit[];
  /** Nearby area ZIPs that are not hits (drawn grey on the map). */
  nearby: ZipRecord[];
  shapes: Map<string, Polygon[]> | null;
};

type Loaded<T> = { key: string; value: T };

/** Wait for an idle moment so drawing shapes never blocks typing or scrolling. */
function whenIdle(fn: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, 200);
  return () => window.clearTimeout(id);
}

/**
 * Loads the state files around the centers and finds the ZIPs in the radius.
 * Boundary shapes are needed to count ZIPs only in "any part" / "entire" mode;
 * in "center" mode they load later, in idle time, just to draw the map.
 */
export function useZipSearch(s: ToolState): ZipSearch {
  const points = useMemo(
    () => s.centers.flatMap((c) => (c.point ? [c.point] : [])),
    [s.centers],
  );
  const centerColors = useMemo(
    () => s.centers.flatMap((c, i) => (c.point ? [i] : [])),
    [s.centers],
  );
  const ringsMiles = useMemo(
    () => s.rings.map((r) => toMiles(r, s.unit)).sort((a, b) => a - b),
    [s.rings, s.unit],
  );
  const outer = ringsMiles[ringsMiles.length - 1] ?? 0;
  const contextMiles = outer * MAP_CONTEXT_FACTOR + 2;

  const [codes, setCodes] = useState<Loaded<string[]> | null>(null);
  const [zips, setZips] = useState<Loaded<ZipRecord[]> | null>(null);
  const [shapes, setShapes] = useState<Loaded<Map<string, Polygon[]>> | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  // 1. Which state files cover the circles (+ map context)?
  const pointsKey = points.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    let live = true;
    if (!points.length) return;
    statesNear(points, contextMiles)
      .then((c) => live && setCodes({ key: pointsKey, value: c }))
      .catch(() => live && setError(DATA_ERROR));
    return () => {
      live = false;
    };
  }, [points, pointsKey, contextMiles]);

  // 2. Load those states' ZIP lists.
  const codesKey = codes ? codes.value.join(",") : "";
  useEffect(() => {
    if (!codesKey) return;
    let live = true;
    Promise.all(codesKey.split(",").map(loadStateZips))
      .then((lists) => {
        if (!live) return;
        setError(null);
        setZips({ key: codesKey, value: lists.flat() });
      })
      .catch(() => live && setError(DATA_ERROR));
    return () => {
      live = false;
    };
  }, [codesKey]);

  // 3. Shapes: right away for any/entire, in idle time for the map otherwise.
  const needShapes = s.mode !== "center";
  const drawShapes = (codes?.value.length ?? 0) <= MAP_SHAPE_MAX_STATES;
  useEffect(() => {
    if (!codesKey || (!needShapes && !drawShapes)) return;
    let live = true;
    const load = () => {
      Promise.all(codesKey.split(",").map(loadStateShapes))
        .then((maps) => {
          if (!live) return;
          const all = new Map<string, Polygon[]>();
          for (const m of maps) for (const [k, v] of m) all.set(k, v);
          setShapes({ key: codesKey, value: all });
        })
        .catch(() => live && needShapes && setError(DATA_ERROR));
    };
    const cancel = needShapes ? (load(), () => {}) : whenIdle(load);
    return () => {
      live = false;
      cancel();
    };
  }, [codesKey, needShapes, drawShapes]);

  const zipList = zips && zips.key === codesKey ? zips.value : null;
  const shapeMap = shapes && shapes.key === codesKey ? shapes.value : null;
  const waiting = !zipList || (needShapes && !shapeMap);

  const allHits = useMemo(() => {
    if (waiting || !zipList) return [];
    return findZipsInRadius({
      zips: zipList,
      centers: points,
      ringsMiles,
      mode: s.mode,
      shapes: needShapes && shapeMap ? shapeMap : undefined,
    });
  }, [waiting, zipList, points, ringsMiles, s.mode, needShapes, shapeMap]);

  const hits = useMemo(
    () =>
      s.stateFilter
        ? allHits.filter((h) => h.zip.state.toLowerCase() === s.stateFilter)
        : allHits,
    [allHits, s.stateFilter],
  );

  const nearby = useMemo(() => {
    if (!zipList) return [];
    const hit = new Set(hits.map((h) => h.zip.zip));
    return zipList.filter(
      (z) =>
        z.type === "area" &&
        !hit.has(z.zip) &&
        points.some((p) => distanceMiles(p, z) <= contextMiles),
    );
  }, [zipList, hits, points, contextMiles]);

  let status: SearchStatus = "ready";
  if (error) status = "error";
  else if (!points.length) status = "idle";
  else if (waiting) status = "loading";

  return {
    status,
    message: error,
    points,
    centerColors,
    ringsMiles,
    allHits,
    hits,
    nearby,
    shapes: shapeMap,
  };
}
