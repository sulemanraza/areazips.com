/**
 * Places the ZIP labels of a map picture (PNG of a bulk result): each label
 * right of its point; a label that would cover one placed before moves down
 * a line at a time (label-grid.ts: same stacking as the line markers), so
 * every ZIP stays readable. Pure.
 */

import { LabelGrid, stackDown, type LabelBox } from "./label-grid";

export type LabelSpot = { x: number; y: number };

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
  const grid = new LabelGrid<LabelBox>(Math.max(w, h));
  return points.map((pt) => {
    // Centered box right of the point; the text baseline sits h / 3 below.
    const box = { x: pt.x + gap + w / 2, y: pt.y, w, h };
    box.y = stackDown(grid, box, h);
    grid.add(box);
    return { x: pt.x + gap, y: box.y + h / 3 };
  });
}
