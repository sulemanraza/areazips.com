/**
 * Map PNG options and page layout (pure, tested): picture sizes, the bands
 * around the map (title, footer) and the map view widened to the paper shape.
 */

export type PngSize = "screen" | "letter-p" | "letter-l" | "a4-p";

export type PngOptions = {
  size: PngSize;
  /** Optional title above the map ("" = none). */
  title: string;
  /** Draw the map key on the picture. */
  legend: boolean;
};

export const DEFAULT_PNG_OPTIONS: PngOptions = {
  size: "screen",
  title: "",
  legend: true,
};

/** Longest title we draw (characters). */
export const PNG_TITLE_MAX = 80;

/**
 * Paper sizes at 150 dpi: sharp on a printer, files stay a few hundred KB.
 * "screen" = the map as it is on screen, at 2× its size for sharp text.
 */
export const PNG_SIZES: Record<
  PngSize,
  { label: string; px: readonly [number, number] | null }
> = {
  screen: { label: "Screen view", px: null },
  "letter-p": { label: "Letter portrait", px: [1275, 1650] },
  "letter-l": { label: "Letter landscape", px: [1650, 1275] },
  "a4-p": { label: "A4 portrait", px: [1240, 1754] },
};

/** Screen view picture: this many pixels per screen pixel, at most this wide. */
const SCREEN_RATIO = 2;
const SCREEN_MAX_W = 2400;
/** Bands in "units" (1 unit = width / 1600, so text keeps its size on paper). */
const FOOTER_UNITS = 132;
const TITLE_UNITS = 84;

export type PngLayout = {
  width: number;
  height: number;
  /** Map area: from y = top to y = top + mapH, full width. */
  top: number;
  mapH: number;
  /** Footer band height (below the map). */
  footer: number;
  /** Size unit for text and spacing (px per 1/1600 of the width). */
  unit: number;
};

/** Canvas size and bands for the chosen size; `screen` = the map's size on screen (CSS px). */
export function pngLayout(
  opts: Pick<PngOptions, "size" | "title">,
  screen: { w: number; h: number },
): PngLayout {
  const paper = PNG_SIZES[opts.size].px;
  const width = paper
    ? paper[0]
    : Math.round(Math.min(SCREEN_MAX_W, screen.w * SCREEN_RATIO));
  const unit = width / 1600;
  const footer = Math.round(FOOTER_UNITS * unit);
  const top = opts.title.trim() ? Math.round(TITLE_UNITS * unit) : 0;
  const mapH = paper
    ? paper[1] - top - footer
    : Math.round((width * screen.h) / Math.max(1, screen.w));
  return { width, height: top + mapH + footer, top, mapH, footer, unit };
}

/**
 * The view box [x, y, w, h] grown around its middle to the picture's shape,
 * so a paper picture shows at least what is on screen (more at the sides).
 */
export function fitViewBox(
  box: readonly [number, number, number, number],
  aspect: number,
): [number, number, number, number] {
  // Not fitView: its 10-unit minimum would zoom a max-zoom view out.
  const [x, y, w, h] = box;
  if (w / h < aspect) {
    const nw = h * aspect;
    return [x - (nw - w) / 2, y, nw, h];
  }
  const nh = w / aspect;
  return [x, y - (nh - h) / 2, w, nh];
}

/** Text cut to fit `max` pixels with "…" (measure = the canvas's measureText width). */
export function fitText(
  text: string,
  max: number,
  measure: (t: string) => number,
): string {
  if (measure(text) <= max) return text;
  let t = text;
  while (t.length > 1 && measure(`${t}…`) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}
