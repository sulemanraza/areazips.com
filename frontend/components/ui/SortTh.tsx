"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export type SortState<K extends string> = [K, 1 | -1];

type Props<K extends string> = {
  col: K;
  sort: SortState<K>;
  onSort: (next: SortState<K>) => void;
  /** Number column: right-aligned (and first click sorts `firstDir`). */
  num?: boolean;
  /** Direction of the first click on this column (default ascending). */
  firstDir?: 1 | -1;
  title?: string;
  /** Screen reader name when the label is short ("Mi"). */
  ariaLabel?: string;
  children: ReactNode;
};

/**
 * Sortable column header of every result table: aria-sort, a button that
 * flips the direction on the second click, and the sort arrow.
 */
export function SortTh<K extends string>(p: Props<K>) {
  const [key, dir] = p.sort;
  const on = key === p.col;
  return (
    <th
      scope="col"
      className={p.num ? "num" : undefined}
      title={p.title}
      aria-sort={on ? (dir > 0 ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        aria-label={p.ariaLabel}
        onClick={() =>
          p.onSort([p.col, on ? (-dir as 1 | -1) : (p.firstDir ?? 1)])
        }
      >
        {p.children}
        {on ? (
          <Icon name={dir > 0 ? "sort-up" : "sort-down"} size={12} />
        ) : null}
      </button>
    </th>
  );
}
