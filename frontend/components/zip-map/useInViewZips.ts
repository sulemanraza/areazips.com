"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapView } from "@/lib/map/map-view";
import type { LngLatBox } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { zipsInBox } from "@/lib/search/zip-facts";
import { MAP_VIEW_DELAY_MS } from "@/lib/site";

/**
 * ZIPs inside the map's visible box ("ZIPs in view"), updated a moment after
 * the map stops moving. `onView` goes to the map.
 */
export function useInViewZips(
  zips: readonly ZipRecord[] | null,
  withPo: boolean,
) {
  const [box, setBox] = useState<LngLatBox | null>(null);
  const timer = useRef(0);
  const onView = useCallback((v: MapView) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBox(v.bbox), MAP_VIEW_DELAY_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const inView = useMemo(() => {
    if (!zips || !box) return [];
    const shown = withPo ? zips : zips.filter((z) => z.type === "area");
    return zipsInBox(shown, box);
  }, [zips, box, withPo]);
  return { inView, onView };
}
