"use client";

import { useEffect, type RefObject } from "react";
import { PANEL_COLLAPSE_MIN_PX } from "@/lib/site";
import { fitPanel, markSteps } from "@/lib/ui/fit-steps";

/** Changes here can change what a panel needs (the map's own changes cannot). */
const WATCHED = ".split-body, .split-top";

/** True when a DOM change happened inside a panel or the stats bar. */
function inWatched(records: MutationRecord[]): boolean {
  return records.some((r) => {
    const t = r.target instanceof Element ? r.target : r.target.parentElement;
    return !!t?.closest(WATCHED);
  });
}

/**
 * Keeps every panel of a tool box at the fewest "compact" steps it needs
 * (lib/ui/fit-steps.ts): checked on mount, on resize, when panels open /
 * close and when their content or the stats bar changes; steps go away again
 * when the space is back. Wide screens only (≥1024 px); phones keep the
 * stacked layout. The stats bar does not follow the panels (that would
 * loop: its height changes the panels' room); its notes go by screen height.
 */
export function useFitSteps(box: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wide = window.matchMedia(`(min-width: ${PANEL_COLLAPSE_MIN_PX}px)`);
    let frame = 0;
    const run = () => {
      frame = 0;
      // Looked up each time: React may replace the panel elements.
      for (const p of el.querySelectorAll<HTMLElement>(".split-body")) {
        if (!wide.matches || p.hidden) markSteps(p, []);
        else fitPanel(p);
      }
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    const resize = new ResizeObserver(later);
    resize.observe(el);
    // Content changes (a new result, a tab switch) do not resize the box.
    const content = new MutationObserver((records) => {
      if (inWatched(records)) later();
    });
    content.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
    wide.addEventListener("change", later);
    // Web fonts change text heights without a DOM change: fit again then.
    // A font used later (the mono digits) loads later: "loadingdone".
    document.fonts?.ready.then(later);
    document.fonts?.addEventListener("loadingdone", later);
    window.addEventListener("load", later);
    run();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      content.disconnect();
      wide.removeEventListener("change", later);
      window.removeEventListener("load", later);
      document.fonts?.removeEventListener("loadingdone", later);
    };
  }, [box]);
}
