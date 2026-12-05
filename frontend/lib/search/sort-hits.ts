import type { ZipHit } from "./inclusion";

export type SortKey = "zip" | "city" | "county" | "state" | "miles";
export type SortDir = 1 | -1;

const value = (h: ZipHit, key: SortKey): string | number =>
  key === "miles" ? h.miles : h.zip[key];

/** Results table order: by one column, ties broken by distance. Does not change the input. */
export function sortHits(
  hits: readonly ZipHit[],
  key: SortKey,
  dir: SortDir,
): ZipHit[] {
  return [...hits].sort((a, b) => {
    const x = value(a, key);
    const y = value(b, key);
    const c =
      typeof x === "number" ? x - (y as number) : x.localeCompare(y as string);
    return (c || a.miles - b.miles) * dir;
  });
}
