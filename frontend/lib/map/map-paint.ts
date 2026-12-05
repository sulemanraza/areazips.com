/**
 * Fill colors of ZIPs on both maps, by token. The SVG map uses the token as a CSS
 * class (styles/zip-map.css, radius-tool.css: --hit, --mix, --edge); the street map
 * reads the same values from this table (tests/unit/map-paint.test.ts keeps the CSS
 * and this table in step).
 *
 * Fill = `color` mixed with the ZIP background (--map-zip) by `mix`.
 */

export type PaintToken = string;

export type Paint = {
  /** CSS custom property of the color, e.g. "--c1". */
  color: string;
  /** Share of the color in the fill, 0..1. */
  mix: number;
  /** Border: the fill color ("hit") or the neutral ZIP line ("line"). */
  edge: "hit" | "line";
};

/** Palette slots --c1 … --c10. */
const SLOTS = 10;
const slot = (i: number) => `--c${(i % SLOTS) + 1}`;

/** Ring fills of the radius tool, smallest ring strongest. */
const RING_MIX = [0.34, 0.22, 0.14] as const;
const CENTER_MIX = 0.32;
/** Choropleth shades (light → dark) of one hue, five groups. */
export const QUANTILE_MIX = [0.14, 0.3, 0.46, 0.62, 0.8] as const;
const CATEGORY_MIX = 0.42;

/** Radius ring `i` (0 = smallest). */
export const ringPaint = (i: number): PaintToken => `r${i}`;
/** Radius center `i` (its field index) when there are several centers. */
export const centerPaint = (i: number): PaintToken => `k${i % SLOTS}`;
/** Choropleth group `i` (0 = lowest values). */
export const quantilePaint = (i: number): PaintToken => `qnt${i}`;
/** Category color `i` (e.g. a county), cycling through the 10 palette colors. */
export const categoryPaint = (i: number): PaintToken => `cty${i % SLOTS}`;
/** No value to color by (e.g. no population estimate). */
export const NO_DATA_PAINT: PaintToken = "nodata";
/** Plain ZIP: background fill, thin neutral border. */
export const PLAIN_PAINT: PaintToken = "plain";

function buildTable(): Record<PaintToken, Paint> {
  const t: Record<PaintToken, Paint> = {};
  RING_MIX.forEach((mix, i) => {
    t[ringPaint(i)] = { color: slot(i), mix, edge: "hit" };
  });
  for (let i = 0; i < SLOTS; i++) {
    t[centerPaint(i)] = { color: slot(i), mix: CENTER_MIX, edge: "hit" };
    t[categoryPaint(i)] = { color: slot(i), mix: CATEGORY_MIX, edge: "line" };
  }
  QUANTILE_MIX.forEach((mix, i) => {
    t[quantilePaint(i)] = { color: slot(0), mix, edge: "line" };
  });
  t[NO_DATA_PAINT] = { color: "--map-nodata", mix: 1, edge: "line" };
  t[PLAIN_PAINT] = { color: slot(0), mix: 0, edge: "line" };
  return t;
}

/** Every paint token and its values. */
export const PAINTS: Readonly<Record<PaintToken, Paint>> = buildTable();

/** Values of a token (unknown tokens draw plain). */
export function paintOf(token: PaintToken): Paint {
  return PAINTS[token] ?? PAINTS[PLAIN_PAINT];
}

/** The street map shows streets under the fills, so strong fills are capped. */
export const STREET_MAX_FILL = 0.7;
