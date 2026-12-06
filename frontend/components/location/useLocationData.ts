"use client";

import { useMemo } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import {
  loadCountySplits,
  loadDetailForPrefixes,
  loadDetailIndex,
  loadNeighbors,
  loadStateShapes,
  loadStateZips,
} from "@/lib/data/loaders";
import { contextZips } from "@/lib/map/location-scene";
import { shapePrefixes } from "@/lib/map/county-scene";
import type { ZipRecord } from "@/lib/search/inclusion";
import { toLocRows } from "@/lib/search/location-list";
import { DETAIL_MAX_KB } from "@/lib/site";
import type { LocationToolData } from "./types";

/** Grey context around a city: its box grown by this share per side. */
const CITY_CONTEXT_MARGIN = 0.2;

/** Detail shapes (ZIP3 files, within DETAIL_MAX_KB) for a city and its context. */
async function loadCityShapes(zips: readonly ZipRecord[]) {
  const index = await loadDetailIndex();
  const sizes = Object.fromEntries(
    Object.entries(index).map(([p, e]) => [p, e[4]]),
  );
  return loadDetailForPrefixes(
    shapePrefixes(zips, zips[0]?.zip ?? "", sizes, DETAIL_MAX_KB),
  );
}

/**
 * Data of a state / city page in the browser: the state's ZIP list at once
 * (the table needs it); county splits in idle time; shapes and neighbors only
 * once the map is on screen (state: the state's shapes; city: the ZIP3 detail
 * files around it).
 */
export function useLocationData(d: LocationToolData, mapInView: boolean) {
  const zips = useAsyncValue(`z|${d.state}`, () => loadStateZips(d.state));
  const splits = useAsyncValue(
    `c|${d.state}`,
    () => loadCountySplits(d.state),
    { idle: true },
  );
  const members = useMemo(() => {
    if (!zips.value) return null;
    if (!d.members) return zips.value;
    const own = new Set(d.members);
    return zips.value.filter((z) => own.has(z.zip));
  }, [zips.value, d.members]);
  const context = useMemo(
    () =>
      d.members && zips.value && members
        ? contextZips(zips.value, members, CITY_CONTEXT_MARGIN)
        : [],
    [d.members, zips.value, members],
  );
  const mapKey = mapInView && members ? d.state : null;
  const neighbors = useAsyncValue(mapKey, () => loadNeighbors(d.state), {
    idle: true,
  });
  const shapes = useAsyncValue(
    mapKey,
    () =>
      d.members
        ? loadCityShapes([...members!, ...context])
        : loadStateShapes(d.state),
    { idle: true },
  );
  const rows = useMemo(
    () =>
      members ? toLocRows(members, d.center, splits.value?.zips ?? null) : null,
    [members, d.center, splits.value],
  );
  return {
    /** Every ZIP of the state (detail card lookups), null while loading. */
    stateZips: zips.value,
    members,
    context,
    rows,
    splits: splits.value,
    neighbors: neighbors.value,
    shapes: shapes.value,
    failed: zips.failed,
  };
}

export type LocationData = ReturnType<typeof useLocationData>;
