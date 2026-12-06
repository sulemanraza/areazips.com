/**
 * Marker and label sizes shared by both maps (SVG map: MapLayers.tsx; street
 * map: streetLayers.ts) and by the label collision math (map-labels.ts), so
 * the two maps look the same and a change is made in one place. Screen pixels.
 */

/** Center pin outline, tip at (0, 0). */
export const PIN_PATH = "M0 0 L-9 -14 A11 11 0 1 1 9 -14 Z";
/** Half the side of a PO Box / unique ZIP square. */
export const PO_HALF_PX = 4.5;
/** ZIP label text size. */
export const ZIP_LABEL_PX = 11;
/** Ring label ("10 mi") text size and its gap above the ring. */
export const RING_LABEL_PX = 12;
export const RING_LABEL_GAP_PX = 4;
/** ZIP labels appear from this web-map zoom on (both maps, same zoom scale). */
export const LABEL_MIN_ZOOM = 9.5;
/** Numbered line marker (distance bulk): text size, height, side padding. */
export const LINE_MARKER_PX = 11;
export const LINE_MARKER_H = 16;
export const LINE_MARKER_PAD = 4;

/** Mono font (ZIP and line labels): about 0.62em per character. */
export const MONO_CHAR_EM = 0.62;
