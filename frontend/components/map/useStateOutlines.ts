"use client";

import { useMemo } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { loadStatesOutline } from "@/lib/data/loaders";
import { withStateOutlines, type MapScene } from "@/lib/map/map-scene";

/**
 * `scene` with the US state outlines (8 KB) as a light background, loaded in
 * idle time once the map is in view (SVG map only; see withStateOutlines).
 */
export function useStateOutlines(
  scene: MapScene,
  mapInView: boolean,
): MapScene {
  const outline = useAsyncValue(
    mapInView ? "outline" : null,
    loadStatesOutline,
    { idle: true },
  );
  return useMemo(
    () => withStateOutlines(scene, outline.value),
    [scene, outline.value],
  );
}
