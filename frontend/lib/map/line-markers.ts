/**
 * Numbered markers of the bulk distance map (one per line, at its "To" ZIP):
 * label "1 · 77005" (line number + ZIP, always together), and markers that
 * would overlap on screen joined into one group marker ("1–4") that splits
 * again when zoomed in. Pure, tested; the SVG map uses it, the street map gets
 * the same from MapLibre's clustering.
 */

import { LINE_MARKER_H, LINE_MARKER_PAD, LINE_MARKER_PX } from "./map-style";

export type LineMarker = { n: number; zip: string; x: number; y: number };

/** One marker on screen: a single line (`ns` has one number) or a group. */
export type MarkerGroup = {
  ns: number[];
  x: number;
  y: number;
  label: string;
};

/** Average character width of the marker font, as a share of its size. */
const CHAR_WIDTH = 0.62;
/** Grid cell (screen px): wider than the widest label ("1000 · 77005"). */
const CELL_PX = 110;

/** Label of one line's marker: "3 · 77005". */
export function markerLabel(n: number, zip: string): string {
  return `${n} · ${zip}`;
}

/**
 * Label of a group: "1–4" for a run, "1, 4" / "2, 5, 9" for up to 3 lines,
 * "1–9 (5)" for more with numbers missing in between.
 */
export function groupLabel(ns: readonly number[]): string {
  const sorted = [...ns].sort((x, y) => x - y);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (sorted.length === max - min + 1)
    return sorted.length === 1 ? String(min) : `${min}–${max}`;
  if (sorted.length <= 3) return sorted.join(", ");
  return `${min}–${max} (${sorted.length})`;
}

/** Marker width in screen px for a label (never narrower than tall). */
export function markerWidth(label: string): number {
  const text = label.length * LINE_MARKER_PX * CHAR_WIDTH;
  return Math.max(LINE_MARKER_H, text + 2 * LINE_MARKER_PAD);
}

type Open = MarkerGroup & { zip: string; w: number };

/**
 * Markers that overlap on screen join the group of the earlier one (lower line
 * numbers first; the group stays where its first line is). `scale` = map units
 * per screen px; x / y in map units. `split` (picture mode): every line keeps
 * its own label, stacked below its neighbour (up to STACK_MAX deep), so a
 * printed map names every ZIP; only beyond that do markers still group.
 */
export function groupMarkers(
  markers: readonly LineMarker[],
  scale: number,
  split = false,
): MarkerGroup[] {
  const cell = CELL_PX * scale;
  const grid = new Map<string, Open[]>();
  const groups: Open[] = [];
  const cellOf = (x: number, y: number) =>
    [Math.floor(x / cell), Math.floor(y / cell)] as const;
  for (const m of [...markers].sort((a, b) => a.n - b.n)) {
    const label = markerLabel(m.n, m.zip);
    const w = markerWidth(label) * scale;
    const hitAt = (y: number) =>
      findOverlap(grid, ...cellOf(m.x, y), { ...m, y }, w, scale);
    const y = split ? freeSpot(m.y, scale, hitAt) : m.y;
    const hit = hitAt(y);
    if (hit) {
      hit.ns.push(m.n);
      hit.label = groupLabel(hit.ns);
      continue;
    }
    const g: Open = { ns: [m.n], x: m.x, y, label, zip: m.zip, w };
    const key = cellOf(m.x, y).join(",");
    grid.set(key, [...(grid.get(key) ?? []), g]);
    groups.push(g);
  }
  return mergeGrown(groups, scale).map(({ ns, x, y, label }) => ({
    ns,
    x,
    y,
    label,
  }));
}

/** Picture mode: most labels stacked below one point. */
const STACK_MAX = 8;
/** Gap between stacked labels (screen px). */
const STACK_GAP = 2;

/** First free y at or below `y` (one label height per step), else `y`. */
function freeSpot(
  y: number,
  scale: number,
  hitAt: (y: number) => Open | undefined,
): number {
  const step = (LINE_MARKER_H + STACK_GAP) * scale;
  for (let k = 0; k < STACK_MAX; k++) {
    if (!hitAt(y + k * step)) return y + k * step;
  }
  return y;
}

const overlaps = (a: Open, b: Open, scale: number) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
  Math.abs(a.y - b.y) < LINE_MARKER_H * scale;

/**
 * A group label ("100–140 (12)") can be wider than the single label it was
 * placed with, so it may now cover a neighbour: join those too, until no
 * label overlaps. Only grown groups are checked (few), so this stays cheap.
 */
function mergeGrown(groups: Open[], scale: number): Open[] {
  for (let again = true; again;) {
    again = false;
    for (const g of groups) {
      if (g.ns.length > 1) g.w = markerWidth(g.label) * scale;
    }
    for (const g of groups.filter((x) => x.ns.length > 1)) {
      const hit = groups.find((o) => o !== g && overlaps(g, o, scale));
      if (!hit) continue;
      const [keep, drop] = g.ns[0] < hit.ns[0] ? [g, hit] : [hit, g];
      keep.ns.push(...drop.ns);
      keep.label = groupLabel(keep.ns);
      groups.splice(groups.indexOf(drop), 1);
      again = true;
      break;
    }
  }
  return groups;
}

/** A group in the 9 cells around (cx, cy) whose label box overlaps the marker's. */
function findOverlap(
  grid: Map<string, Open[]>,
  cx: number,
  cy: number,
  m: LineMarker,
  w: number,
  scale: number,
): Open | undefined {
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const hit = (grid.get(`${cx + dx},${cy + dy}`) ?? []).find((g) =>
        overlaps(g, { ...m, ns: [], label: "", w }, scale),
      );
      if (hit) return hit;
    }
  }
  return undefined;
}
