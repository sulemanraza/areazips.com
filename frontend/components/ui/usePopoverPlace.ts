"use client";

import { useEffect, type RefObject } from "react";
import { TOOL_BOX_ATTR } from "@/lib/ui/scroll-ui";

/** Gap between the button and its popover, and to the edges (px). */
const EDGE = 8;

type Box = { left: number; top: number; right: number; bottom: number };

/**
 * Top (px) for a popover of height `h` next to a button box: below when it
 * fits there, else above, else pinned inside [minTop, maxBottom].
 */
export function popoverTop(
  button: { top: number; bottom: number },
  h: number,
  screenH: number,
  minTop = 0,
): number {
  if (button.bottom + EDGE + h <= screenH - EDGE) return button.bottom + EDGE;
  if (button.top - EDGE - h >= minTop + EDGE) return button.top - EDGE - h;
  return Math.max(minTop + EDGE, screenH - EDGE - h);
}

/**
 * Where a popover of size w × h goes next to its button: lined up with the
 * button, shifted so it stays fully inside `bounds` (the visible part of the
 * tool box, or the screen without its scrollbar), flipped above when there
 * is no room below.
 */
export function popoverPlace(
  button: Box,
  size: { w: number; h: number },
  bounds: Box,
): { left: number; top: number } {
  const maxLeft = bounds.right - EDGE - size.w;
  const left = Math.max(bounds.left + EDGE, Math.min(button.left, maxLeft));
  const top = popoverTop(button, size.h, bounds.bottom, bounds.top);
  return { left, top };
}

/** Visible screen without scrollbars, cut to the tool box when it has room. */
function boundsFor(button: HTMLElement, size: { w: number; h: number }): Box {
  const screen = {
    left: 0,
    top: 0,
    right: document.documentElement.clientWidth,
    bottom: document.documentElement.clientHeight,
  };
  const tool = button.closest(`[${TOOL_BOX_ATTR}]`)?.getBoundingClientRect();
  if (!tool) return screen;
  const cut = {
    left: Math.max(screen.left, tool.left),
    top: Math.max(screen.top, tool.top),
    right: Math.min(screen.right, tool.right),
    bottom: Math.min(screen.bottom, tool.bottom),
  };
  // Only where the popover fits: else the whole screen.
  const wide = cut.right - cut.left >= size.w + 2 * EDGE;
  const tall = cut.bottom - cut.top >= size.h + 2 * EDGE;
  return {
    left: wide ? cut.left : screen.left,
    right: wide ? cut.right : screen.right,
    top: tall ? cut.top : screen.top,
    bottom: tall ? cut.bottom : screen.bottom,
  };
}

/**
 * Places a browser popover (top layer) next to its button when it opens,
 * using its real size (measured once open; hidden until placed), inside the
 * screen and the tool box. It closes when the page (or a box around it)
 * scrolls or the window resizes, so it never floats away from its button;
 * outside clicks and Esc close it too (popover="auto"). Position goes through
 * CSS variables (--pop-left / --pop-top), like the map tooltip.
 */
export function usePopoverPlace(
  button: RefObject<HTMLElement | null>,
  popover: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const el = popover.current;
    if (!el) return;
    const close = (e: Event) => {
      // Scrolling inside the popover itself is fine.
      if (e.target instanceof Node && el.contains(e.target)) return;
      if (el.matches(":popover-open")) el.hidePopover();
    };
    const hide = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") el.dataset.placing = "";
    };
    const toggle = (e: Event) => {
      const open = (e as ToggleEvent).newState === "open";
      const opts = { capture: true, passive: true } as const;
      if (!open) {
        window.removeEventListener("scroll", close, opts);
        window.removeEventListener("resize", close);
        return;
      }
      if (!button.current) return;
      const size = { w: el.offsetWidth, h: el.offsetHeight };
      const at = popoverPlace(
        button.current.getBoundingClientRect(),
        size,
        boundsFor(button.current, size),
      );
      el.style.setProperty("--pop-left", `${at.left}px`);
      el.style.setProperty("--pop-top", `${at.top}px`);
      delete el.dataset.placing;
      window.addEventListener("scroll", close, opts);
      window.addEventListener("resize", close);
    };
    el.addEventListener("beforetoggle", hide);
    el.addEventListener("toggle", toggle);
    return () => {
      el.removeEventListener("beforetoggle", hide);
      el.removeEventListener("toggle", toggle);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [button, popover]);
}
