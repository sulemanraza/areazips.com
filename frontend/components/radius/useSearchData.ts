"use client";

import { useMemo } from "react";
import {
  loadShapesForStates,
  loadStates,
  loadZipsForStates,
  statesNear,
} from "@/lib/data/loaders";
import type { LatLng, Polygon } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { MAP_SHAPE_MAX_STATES } from "@/lib/site";
import { useAsyncValue } from "@/components/ui/useAsyncValue";

export type StatesNear = {
  /** Lowercase codes of the state files around the centers; null while loading. */
  codes: string[] | null;
  failed: boolean;
};

/**
 * Which state files cover the circles. Worked out in the same render as the
 * centers (states.json is loaded once), so codes never lag behind a moved center.
 */
export function useStatesNear(
  points: readonly LatLng[],
  radiusMiles: number,
  retryToken: string,
): StatesNear {
  const states = useAsyncValue("states", loadStates, { retryToken });
  const list = states.value;
  const key = list ? statesNear(list, points, radiusMiles).join(",") : null;
  // Same codes → same array, so later loads and memos do not re-run.
  const codes = useMemo(
    () => (key === null ? null : key ? key.split(",") : []),
    [key],
  );
  return { codes, failed: states.failed };
}

/** The ZIP lists of these state files, as one list (null while loading). */
export function useZipList(
  codes: readonly string[] | null,
  retryToken: string,
) {
  const key = codes?.length ? codes.join(",") : null;
  return useAsyncValue<ZipRecord[]>(key, () => loadZipsForStates(codes ?? []), {
    retryToken,
  });
}

/**
 * Boundary shapes of these state files. Needed right away to count ZIPs in
 * "any part" / "entire" mode; otherwise loaded in idle time, only to draw the
 * map once the map is (near) on screen, and skipped when too many states are involved.
 */
export function useShapes(
  codes: readonly string[] | null,
  needed: boolean,
  retryToken: string,
  mapInView: boolean,
) {
  const draw = mapInView && !!codes && codes.length <= MAP_SHAPE_MAX_STATES;
  const key = codes?.length && (needed || draw) ? codes.join(",") : null;
  return useAsyncValue<Map<string, Polygon[]>>(
    key,
    () => loadShapesForStates(codes ?? []),
    { idle: !needed, retryToken },
  );
}
