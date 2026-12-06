/**
 * Spatial grid of label boxes (map units, centered on x / y), so "does this
 * label cover another one?" looks at the 9 cells around it instead of every
 * label. Shared by the numbered line markers and the ZIP labels of a map
 * picture. Pure.
 */

export type LabelBox = { x: number; y: number; w: number; h: number };

/** Most lines a picture label moves down before it is left where it is. */
export const STACK_MAX = 8;

export class LabelGrid<T extends LabelBox> {
  private cells = new Map<string, T[]>();

  /** `cell` must be at least as large as the widest / tallest box. */
  constructor(private readonly cell: number) {}

  private key(x: number, y: number, dx = 0, dy = 0): string {
    return `${Math.floor(x / this.cell) + dx},${Math.floor(y / this.cell) + dy}`;
  }

  add(box: T): void {
    const k = this.key(box.x, box.y);
    const list = this.cells.get(k);
    if (list) list.push(box);
    else this.cells.set(k, [box]);
  }

  remove(box: T): void {
    const list = this.cells.get(this.key(box.x, box.y));
    const i = list?.indexOf(box) ?? -1;
    if (list && i >= 0) list.splice(i, 1);
  }

  /** A stored box (other than `box` itself) that `box` overlaps, if any. */
  hit(box: LabelBox): T | undefined {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const found = this.cells
          .get(this.key(box.x, box.y, dx, dy))
          ?.find((o) => o !== box && overlaps(o, box));
        if (found) return found;
      }
    }
    return undefined;
  }
}

/** True when two centered boxes overlap. */
export function overlaps(a: LabelBox, b: LabelBox): boolean {
  return (
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
    Math.abs(a.y - b.y) < (a.h + b.h) / 2
  );
}

/**
 * First y at or below `box.y` (one `step` at a time, up to STACK_MAX) where
 * the box covers nothing in `grid`; `box.y` itself when there is none.
 */
export function stackDown(
  grid: LabelGrid<LabelBox>,
  box: LabelBox,
  step: number,
): number {
  for (let k = 0; k < STACK_MAX; k++) {
    const y = box.y + k * step;
    if (!grid.hit({ ...box, y })) return y;
  }
  return box.y;
}
