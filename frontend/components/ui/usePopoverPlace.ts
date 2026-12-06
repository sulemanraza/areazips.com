"use client";

import { useEffect, type RefObject } from "react";

/** Gap between the button and its popover, and to the screen edges (px). */
const EDGE = 8;

/**
 * Places a browser popover (top layer) next to its button when it opens:
 * below when there is no room above, kept inside the screen. Position goes
 * through CSS variables (--pop-left / --pop-top) and data-side, like the map
 * tooltip; the CSS uses them.
 */
export function usePopoverPlace(
  button: RefObject<HTMLElement | null>,
  popover: RefObject<HTMLElement | null>,
  size: { w: number; h: number },
): void {
  const { w, h } = size;
  useEffect(() => {
    const el = popover.current;
    if (!el) return;
    const place = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open" || !button.current) return;
      const r = button.current.getBoundingClientRect();
      const left = Math.min(
        Math.max(EDGE, r.left),
        window.innerWidth - w - EDGE,
      );
      const below = r.top < h + EDGE;
      el.style.setProperty("--pop-left", `${left}px`);
      el.style.setProperty(
        "--pop-top",
        below ? `${r.bottom + EDGE}px` : `${r.top - EDGE}px`,
      );
      el.dataset.side = below ? "below" : "above";
    };
    el.addEventListener("beforetoggle", place);
    return () => el.removeEventListener("beforetoggle", place);
  }, [button, popover, w, h]);
}
