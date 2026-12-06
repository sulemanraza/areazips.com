"use client";

import { useEffect, type RefObject } from "react";

/** Gap between the button and its popover, and to the screen edges (px). */
const EDGE = 8;

/**
 * Top (px) for a popover of height `h` next to a button box: below when it
 * fits there, else above, else pinned inside the screen (never cut off).
 */
export function popoverTop(
  button: { top: number; bottom: number },
  h: number,
  screenH: number,
): number {
  if (button.bottom + EDGE + h <= screenH - EDGE) return button.bottom + EDGE;
  if (button.top - EDGE - h >= EDGE) return button.top - EDGE - h;
  return Math.max(EDGE, screenH - EDGE - h);
}

/**
 * Places a browser popover (top layer) next to its button when it opens,
 * using its real height (measured once it is open; hidden until placed), kept
 * inside the screen. Position goes through CSS variables (--pop-left /
 * --pop-top), like the map tooltip. `width`: the popover's width (px).
 */
export function usePopoverPlace(
  button: RefObject<HTMLElement | null>,
  popover: RefObject<HTMLElement | null>,
  width: number,
): void {
  useEffect(() => {
    const el = popover.current;
    if (!el) return;
    const hide = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") el.dataset.placing = "";
    };
    const place = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open" || !button.current) return;
      const r = button.current.getBoundingClientRect();
      const left = Math.min(
        Math.max(EDGE, r.left),
        window.innerWidth - width - EDGE,
      );
      const top = popoverTop(r, el.offsetHeight, window.innerHeight);
      el.style.setProperty("--pop-left", `${left}px`);
      el.style.setProperty("--pop-top", `${top}px`);
      delete el.dataset.placing;
    };
    el.addEventListener("beforetoggle", hide);
    el.addEventListener("toggle", place);
    return () => {
      el.removeEventListener("beforetoggle", hide);
      el.removeEventListener("toggle", place);
    };
  }, [button, popover, width]);
}
