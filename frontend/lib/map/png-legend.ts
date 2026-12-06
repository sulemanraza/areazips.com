/**
 * Reads the map key shown over a map (MapLegend) for the PNG: title, labels
 * and the colors the browser resolved, so the picture's key always matches
 * the page in either theme. Browser only.
 */

import type { PngLegend } from "./png-draw";

/** The map key inside `box` (the .mapbox element), or null when it has none. */
export function readLegend(box: HTMLElement | null): PngLegend | null {
  const key = box?.querySelector(".key-box");
  if (!key) return null;
  const items = [...key.querySelectorAll<HTMLElement>(".key li")].flatMap(
    (li) => {
      const mark = li.querySelector<HTMLElement>("i");
      const label = li.textContent?.trim() ?? "";
      if (!mark || !label) return [];
      const shape = mark.classList.contains("key-swatch")
        ? ("swatch" as const)
        : mark.classList.contains("po")
          ? ("square" as const)
          : ("dot" as const);
      return [{ label, color: getComputedStyle(mark).backgroundColor, shape }];
    },
  );
  const title =
    key.querySelector(".key-toggle")?.textContent?.trim() || "Map key";
  return items.length ? { title, items } : null;
}
