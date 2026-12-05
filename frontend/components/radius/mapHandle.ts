import type { LatLng } from "@/lib/geo";

/**
 * What every map view (SVG map, street map) can do. ZipMap's buttons, Esc, the
 * results table and full screen talk only to this, so a map feature works on
 * BOTH maps (CLAUDE.md §9).
 */
export type MapHandle = {
  /** Factor < 1 zooms in (smooth unless reduced motion). */
  zoomBy: (factor: number) => void;
  /** Show every center's largest ring. */
  fitHome: (smooth?: boolean) => void;
  /** Zoom to one ZIP (from the results table). */
  showZip: (zip: string) => void;
};

/** What a map view reports back; ZipMap handles it the same way for both maps. */
export type MapEvents = {
  /** Mouse over a ZIP (null = none) at a screen point: tooltip + table row. */
  onHover: (zip: string | null, clientX: number, clientY: number) => void;
  /** Click on a ZIP: include / exclude. */
  onTapZip: (zip: string) => void;
  /** Click while "move center" is on. */
  onPickPoint: (point: LatLng) => void;
};
