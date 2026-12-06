"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once the element `selector` inside `ref` (or `ref` itself) reaches the
 * screen, then stays true. Lets a tool skip heavy map data (shapes) while its map
 * is still below the first screen, e.g. on phones. No look-ahead margin: on
 * phones the maps start just below the first screen, and a margin would load
 * them at once.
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
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setSeen(true);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, selector, seen]);
  return seen;
}
