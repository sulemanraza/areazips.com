/**
 * Places the ZIP labels of a map picture (PNG of a bulk result): each label
 * right of its point; a label that would cover one placed before moves down
 * a line at a time (up to STACK_MAX), so every ZIP stays readable. Pure.
 */

export type LabelSpot = { x: number; y: number };

/** Most lines a label moves down before it is left where it is. */
const STACK_MAX = 6;

/**
 * Label positions (text baseline-left) for points in map units; `w` / `h` =
 * label width / line height in map units, `gap` = space between point and text.
 */
export function placeLabels(
  points: readonly LabelSpot[],
  w: number,
  h: number,
  gap: number,
): LabelSpot[] {
  const placed: LabelSpot[] = [];
  const free = (x: number, y: number) =>
    placed.every((o) => Math.abs(o.x - x) >= w || Math.abs(o.y - y) >= h);
  for (const pt of points) {
    const x = pt.x + gap;
    const base = pt.y + h / 3;
    let y = base;
    for (let k = 1; k <= STACK_MAX && !free(x, y); k++) y = base + k * h;
    placed.push({ x, y: free(x, y) ? y : base });
  }
  return placed;
}
