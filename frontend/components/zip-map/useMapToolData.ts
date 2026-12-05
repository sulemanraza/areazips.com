"use client";

import { useAsyncValue } from "@/components/ui/useAsyncValue";
import {
  loadCountySplits,
  loadNeighbors,
  loadStateShapes,
  loadStateZips,
  loadStates,
  loadStatesOutline,
} from "@/lib/data/loaders";

/**
 * Data of the ZIP code map. First view: only the state list and the small state
 * outline file. A state's ZIPs, shapes and neighbors load when it is picked
 * (search or state select); county splits only when a ZIP of it is selected.
 */
export function useMapToolData(state: string | null, wantSplits: boolean) {
  const states = useAsyncValue("states", loadStates);
  const outline = useAsyncValue("outline", loadStatesOutline);
  const zips = useAsyncValue(state, () => loadStateZips(state ?? ""));
  const shapes = useAsyncValue(state, () => loadStateShapes(state ?? ""));
  const neighbors = useAsyncValue(state, () => loadNeighbors(state ?? ""));
  const splits = useAsyncValue(wantSplits ? state : null, () =>
    loadCountySplits(state ?? ""),
  );
  const failed =
    states.failed ||
    outline.failed ||
    zips.failed ||
    shapes.failed ||
    neighbors.failed;
  const ready = !state || (!!zips.value && !!shapes.value && !!neighbors.value);
  return {
    states: states.value,
    outline: outline.value,
    zips: zips.value,
    shapes: shapes.value,
    neighbors: neighbors.value,
    splits: splits.value,
    status: failed ? "error" : ready ? "ready" : "loading",
  } as const;
}

export type MapToolData = ReturnType<typeof useMapToolData>;
