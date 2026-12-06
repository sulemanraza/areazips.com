import type { LatLng } from "@/lib/search/geo";
import type { Camera, MapView } from "@/lib/map/map-view";

/**
 * What every map view (SVG map, street map) can do. ZipMap's buttons, Esc, the
 * tables and full screen talk only to this, so a map feature works on BOTH maps
 * (CLAUDE.md §9).
 */
export type MapHandle = {
  /** Factor < 1 zooms in (smooth unless reduced motion). */
  zoomBy: (factor: number) => void;
  /** Show the scene's home box. */
  fitHome: (smooth?: boolean) => void;
  /** Zoom to one ZIP (and its neighbors, if given). */
  showZip: (zip: string, withZips?: readonly string[]) => void;
  /** Center and zoom now (null before the map has a size). */
  getCamera: () => Camera | null;
  /** Look at a camera at once: switching maps keeps the same place and zoom. */
  setCamera: (cam: Camera) => void;
};

/** What a map view reports back; ZipMap handles it the same way for both maps. */
export type MapEvents = {
  /** Mouse over a ZIP (null = none) at a screen point: tooltip + table row. */
  onHover: (zip: string | null, clientX: number, clientY: number) => void;
  /** Mouse over a numbered line marker (bulk distance; null = none): tooltip + table row. */
  onHoverLine: (n: number | null, clientX: number, clientY: number) => void;
  /** Click on a ZIP. */
  onTapZip: (zip: string) => void;
  /** Click on the map where there is no ZIP (or any click in "pick a point" mode). */
  onTapPoint: (point: LatLng) => void;
  /** Zoom and visible box after the view moved (ZIPs in view, detail shapes). */
  onView: (view: MapView) => void;
};
