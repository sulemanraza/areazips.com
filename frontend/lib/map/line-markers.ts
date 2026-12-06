/**
 * Numbered markers of the bulk distance map (one per line, at its "To" ZIP):
 * label "1 · 77005" (line number + ZIP, always together), and markers that
 * would overlap on screen joined into one group marker ("1–4") that splits
 * again when zoomed in. Pure, tested; the SVG map uses it, the street map gets
 * the same from MapLibre's clustering.
 */

import { LabelGrid, stackDown } from "./label-grid";
import {
  LINE_MARKER_H,
  LINE_MARKER_PAD,
  LINE_MARKER_PX,
  MONO_CHAR_EM,
} from "./map-style";

export type LineMarker = { n: number; zip: string; x: number; y: number };

/** One marker on screen: a single line (`ns` has one number) or a group. */
export type MarkerGroup = {
  ns: number[];
  x: number;
  y: number;
  label: string;
};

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
  return sortedGroupLabel([...ns].sort((x, y) => x - y));
}

/** groupLabel for numbers already in order (no copy, no sort). */
function sortedGroupLabel(sorted: readonly number[]): string {
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (sorted.length === max - min + 1)
    return sorted.length === 1 ? String(min) : `${min}–${max}`;
  if (sorted.length <= 3) return sorted.join(", ");
  return `${min}–${max} (${sorted.length})`;
}

/** Marker width in screen px for a label (never narrower than tall). */
export function markerWidth(label: string): number {
  const text = label.length * LINE_MARKER_PX * MONO_CHAR_EM;
  return Math.max(LINE_MARKER_H, text + 2 * LINE_MARKER_PAD);
}

/**
 * Scale used for grouping: rounded up to steps of 2^¼, so a smooth zoom
 * regroups a few times instead of on every frame (rounding up only ever
 * groups a bit more, never lets labels overlap).
 */
export function groupingScale(scale: number): number {
  return 2 ** (Math.ceil(Math.log2(scale) * 4) / 4);
}

/** A marker or group being placed: its label box in map units. */
type Open = MarkerGroup & { w: number; h: number };

/** Gap between stacked picture labels (screen px). */
const STACK_GAP = 2;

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
  const grid = new LabelGrid<Open>(CELL_PX * scale);
  const groups: Open[] = [];
  const h = LINE_MARKER_H * scale;
  const step = (LINE_MARKER_H + STACK_GAP) * scale;
  for (const m of [...markers].sort((a, b) => a.n - b.n)) {
    const label = markerLabel(m.n, m.zip);
    const box: Open = { ns: [m.n], x: m.x, y: m.y, label, h, w: 0 };
    box.w = markerWidth(label) * scale;
    if (split) box.y = stackDown(grid, box, step);
    const hit = grid.hit(box);
    if (hit) {
      hit.ns.push(m.n); // markers come in line order: ns stays sorted
      relabel(hit, scale);
      continue;
    }
    grid.add(box);
    groups.push(box);
  }
  return mergeGrown(groups, grid, scale);
}

/** New label (and width) after a group gained lines. */
function relabel(g: Open, scale: number): void {
  g.label = sortedGroupLabel(g.ns);
  g.w = markerWidth(g.label) * scale;
}

/**
 * A group label ("100–140 (12)") can be wider than the single label it was
 * placed with, so it may now cover a neighbour: join those too, until no
 * label overlaps. Only grown groups are checked, through the grid.
 */
function mergeGrown(
  groups: Open[],
  grid: LabelGrid<Open>,
  scale: number,
): Open[] {
  const gone = new Set<Open>();
  const todo = groups.filter((g) => g.ns.length > 1);
  for (let g = todo.pop(); g; g = todo.pop()) {
    if (gone.has(g)) continue;
    const hit = grid.hit(g);
    if (!hit) continue;
    const [keep, drop] = g.ns[0] < hit.ns[0] ? [g, hit] : [hit, g];
    keep.ns = [...keep.ns, ...drop.ns].sort((a, b) => a - b);
    relabel(keep, scale);
    grid.remove(drop);
    gone.add(drop);
    todo.push(keep);
  }
  return groups.filter((g) => !gone.has(g));
}
