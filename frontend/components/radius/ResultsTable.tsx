"use client";

import { formatCount, formatDistance } from "@/lib/totals";

import { useMemo, useState, type Dispatch } from "react";
import { Icon } from "@/components/Icon";
import type { Unit } from "@/lib/geo";
import type { ZipHit, ZipType } from "@/lib/inclusion";
import { TABLE_PAGE_SIZE } from "@/lib/site";
import { sortHits, type SortDir, type SortKey } from "@/lib/sort-hits";
import type { ToolAction } from "@/lib/tool-state";
import { hitColorClass } from "@/lib/search-view";

type Props = {
  /** Hits of the current tab. */
  rows: readonly ZipHit[];
  tab: ZipType;
  excluded: ReadonlySet<string>;
  unit: Unit;
  colors: readonly number[] | null;
  /** Text shown when there are no rows (loading, error or empty). */
  emptyText: string;
  dispatch: Dispatch<ToolAction>;
  onShowZip: (zip: string) => void;
  onHover: (zip: string | null) => void;
};

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "zip", label: "ZIP" },
  { key: "miles", label: "" },
  { key: "city", label: "City" },
  { key: "county", label: "County" },
  { key: "state", label: "State" },
];

/** Sortable results table with include/exclude checkboxes; every map action is possible here too. */
export function ResultsTable({
  rows,
  tab,
  excluded,
  unit,
  colors,
  emptyText,
  dispatch,
  onShowZip,
  onHover,
}: Props) {
  const [sort, setSort] = useState<[SortKey, SortDir]>(["miles", 1]);
  const [limit, setLimit] = useState(TABLE_PAGE_SIZE);
  const sorted = useMemo(() => sortHits(rows, sort[0], sort[1]), [rows, sort]);
  const shown = sorted.slice(0, limit);
  const allOn = rows.length > 0 && rows.every((h) => !excluded.has(h.zip.zip));
  const what = tab === "po" ? "PO Box and unique ZIP codes" : "Area ZIP codes";

  const toggleAll = (on: boolean) =>
    dispatch({
      type: "setExcluded",
      zips: rows.map((h) => h.zip.zip),
      excluded: !on,
    });

  return (
    <div className="tbl-wrap">
      <table aria-label={`${what} in the search area`}>
        <thead>
          <tr>
            <th scope="col">
              <input
                type="checkbox"
                checked={allOn}
                disabled={!rows.length}
                aria-label={`Include all ${what.toLowerCase()} in this list`}
                onChange={(e) => toggleAll(e.target.checked)}
              />
            </th>
            {COLUMNS.map((c) => {
              const on = sort[0] === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={c.key === "miles" ? "num" : undefined}
                  aria-sort={
                    on ? (sort[1] > 0 ? "ascending" : "descending") : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSort([c.key, on ? (-sort[1] as SortDir) : 1])
                    }
                  >
                    {c.key === "miles"
                      ? unit === "mi"
                        ? "Miles"
                        : "Km"
                      : c.label}
                    {on ? (
                      <Icon
                        name={sort[1] > 0 ? "sort-up" : "sort-down"}
                        size={12}
                      />
                    ) : null}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((h) => {
            const z = h.zip;
            const off = excluded.has(z.zip);
            return (
              <tr
                key={z.zip}
                className={off ? "off" : undefined}
                onMouseEnter={() => onHover(z.zip)}
                onMouseLeave={() => onHover(null)}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={!off}
                    aria-label={`Include ${z.zip}`}
                    onChange={(e) =>
                      dispatch({
                        type: "setExcluded",
                        zips: [z.zip],
                        excluded: !e.target.checked,
                      })
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="zip zip-btn"
                    aria-label={`Show ${z.zip} on the map`}
                    onClick={() => onShowZip(z.zip)}
                  >
                    {z.zip}
                  </button>
                </td>
                <td className="num">
                  <span
                    className={`cdot ${hitColorClass(h, colors)}`}
                    aria-hidden="true"
                  />
                  {formatDistance(h.miles, unit)}
                </td>
                <td className="wrap">{z.city}</td>
                <td className="wrap">{z.county}</td>
                <td>{z.state}</td>
              </tr>
            );
          })}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} className="empty">
                {emptyText}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      {rows.length > limit ? (
        <button
          type="button"
          className="btn sm more-btn"
          onClick={() => setLimit(limit + TABLE_PAGE_SIZE)}
        >
          Show more ({formatCount(rows.length - limit)} left)
        </button>
      ) : null}
    </div>
  );
}
