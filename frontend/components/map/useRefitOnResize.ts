"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { whenSizeSettles } from "@/components/ui/useFullscreen";
import type { LngLatBox } from "@/lib/search/geo";
import { boxContains, type MapView } from "@/lib/map/map-view";

/**
 * Window resized (or the tool got taller / shorter): while the map still
 * shows the whole home area (the user has not zoomed in), fit it again so it
 * fills the new size. Returns the onView wrapper that keeps the last view.
 */
export function useRefitOnResize(
  box: RefObject<HTMLElement | null>,
  home: LngLatBox,
  refit: () => void,
): (view: MapView) => void {
  const last = useRef<MapView | null>(null);
  const homeRef = useRef(home);
  const refitRef = useRef(refit);
  useEffect(() => {
    homeRef.current = home;
    refitRef.current = refit;
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let size = `${el.clientWidth}x${el.clientHeight}`;
    let stop = () => {};
    const ro = new ResizeObserver(() => {
      const now = `${el.clientWidth}x${el.clientHeight}`;
      if (now === size) return;
      size = now;
      const v = last.current;
      if (!v || !boxContains(v.bbox, homeRef.current)) return;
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
