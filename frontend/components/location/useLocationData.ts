"use client";

import { useMemo } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import {
  loadCountySplits,
  loadDetailShapesFor,
  loadNeighbors,
  loadStateShapes,
  loadStateZips,
} from "@/lib/data/loaders";
import { contextZips } from "@/lib/map/location-scene";
import { toLocRows, withSplits } from "@/lib/search/location-list";
import { CITY_CONTEXT_MARGIN, DETAIL_MAX_KB } from "@/lib/site";
import type { LocationToolData } from "./types";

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
  // A state's files do not depend on its ZIP list: they load as soon as
  // the map is on screen. A city needs its ZIPs to pick the detail files.
  const mapKey = mapInView ? d.state : null;
  const neighbors = useAsyncValue(mapKey, () => loadNeighbors(d.state), {
    idle: true,
  });
  const cityZips = d.members && members ? [...members, ...context] : null;
  const shapes = useAsyncValue(
    d.members ? (mapInView && cityZips ? `city|${d.state}` : null) : mapKey,
    () =>
      cityZips
        ? loadDetailShapesFor(cityZips, cityZips[0]?.zip ?? "", DETAIL_MAX_KB)
        : loadStateShapes(d.state),
    { idle: true },
  );
  // Rows once per ZIP list; the HUD splits (idle) change only the split rows.
  const base = useMemo(
    () => (members ? toLocRows(members, d.center, null) : null),
    [members, d.center],
  );
  const rows = useMemo(
    () => (base && splits.value ? withSplits(base, splits.value.zips) : base),
    [base, splits.value],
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
