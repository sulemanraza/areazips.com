"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Load when the element really reaches the screen (no look-ahead): on phones the
 * maps start just below the first screen, and a margin would load them at once.
 */
const MARGIN = "0px";

/**
 * True once the element `selector` inside `ref` (or `ref` itself) comes near the
 * screen, then stays true. Lets a tool skip heavy map data (shapes) while its map
 * is still below the first screen, e.g. on phones.
 */
export function useInView(
  ref: RefObject<HTMLElement | null>,
  selector?: string,
): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return;
    const root = ref.current;
    const el = selector ? root?.querySelector(selector) : root;
    if (!el || typeof IntersectionObserver !== "function") {
      // No observer (old browser): behave as "in view", never hide the map.
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setSeen(true);
      },
      { rootMargin: MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, selector, seen]);
  return seen;
}
