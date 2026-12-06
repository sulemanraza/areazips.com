"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { whenSizeSettles } from "@/components/ui/useFullscreen";
import type { LngLatBox } from "@/lib/search/geo";
import { boxContains, type MapView } from "@/lib/map/map-view";

/**
 * Refits the map to its home area once its box has a new size: always after
 * the layout changed (`layoutKey`: panels opened / closed, full screen), and
 * after other resizes (window, tool height) only while the whole home area
 * still shows (the user has not zoomed in). Returns the onView callback that
 * keeps the last view.
 */
export function useRefitOnResize(
  box: RefObject<HTMLElement | null>,
  home: LngLatBox,
  refit: () => void,
  layoutKey: string,
): (view: MapView) => void {
  const last = useRef<MapView | null>(null);
  const homeRef = useRef(home);
  const refitRef = useRef(refit);
  const forced = useRef(false);
  useEffect(() => {
    homeRef.current = home;
    refitRef.current = refit;
  });
  // Layout changed (and on mount): refit once the size settles.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    forced.current = true;
    return whenSizeSettles(el, () => {
      forced.current = false;
      refitRef.current();
    });
  }, [box, layoutKey]);
  // Any other resize: refit only while the home area still shows.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let stop = () => {};
    const ro = new ResizeObserver(([entry]) => {
      const v = last.current;
      if (forced.current || !v || !boxContains(v.bbox, homeRef.current)) return;
      if (!entry.contentRect.width) return;
      stop();
      stop = whenSizeSettles(el, () => refitRef.current());
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      stop();
    };
  }, [box]);
  return useCallback((view: MapView) => {
    last.current = view;
  }, []);
}
