"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { LABELS } from "@/lib/data/country";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";
import { sortZips, type ZipSortKey } from "@/lib/search/zip-facts";
import { TABLE_PAGE_SIZE } from "@/lib/site";
import { ExportBar, type ExportBarState } from "@/components/ui/ExportBar";

const COLUMNS: { key: ZipSortKey; label: string; num?: boolean }[] = [
  { key: "zip", label: LABELS.postalCodeShort },
  { key: "city", label: LABELS.place },
  { key: "pop", label: "Population", num: true },
];

type Props = {
  rows: readonly ZipRecord[];
  /** Why the list is empty (no state yet, loading, nothing in view). */
  emptyText: string;
  selected: string | null;
  hoverZip: string | null;
  onHover: (zip: string | null) => void;
  onSelect: (zip: string) => void;
  exports: ExportBarState;
};

/** "ZIPs in view" tab: sortable table of the visible ZIPs, plus Excel / CSV / copy. */
export function InViewList(p: Props) {
  const [sort, setSort] = useState<[ZipSortKey, 1 | -1]>(["zip", 1]);
  const [more, setMore] = useState({ of: p.rows, limit: TABLE_PAGE_SIZE });
  const limit = more.of === p.rows ? more.limit : TABLE_PAGE_SIZE;
  const sorted = useMemo(
    () => sortZips(p.rows, sort[0], sort[1]),
    [p.rows, sort],
  );
  return (
    <div className="inview">
      <div className="tbl-wrap">
        <table aria-labelledby="side-tab-list">
          <thead>
            <tr>
              {COLUMNS.map((c) => {
                const on = sort[0] === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={c.num ? "num" : undefined}
                    aria-sort={
                      on ? (sort[1] > 0 ? "ascending" : "descending") : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSort([c.key, on ? (-sort[1] as 1 | -1) : 1])
                      }
                    >
                      {c.label}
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
            {sorted.slice(0, limit).map((z) => {
              const cls = [
                z.zip === p.selected ? "sel" : "",
                z.zip === p.hoverZip ? "hl" : "",
              ].join(" ");
              return (
                <tr
                  key={z.zip}
                  data-zip={z.zip}
                  className={cls.trim() || undefined}
                  onMouseEnter={() => p.onHover(z.zip)}
                  onMouseLeave={() => p.onHover(null)}
                >
                  <td>
                    <button
                      type="button"
                      className="zip-btn zip"
                      aria-pressed={z.zip === p.selected}
                      onClick={() => p.onSelect(z.zip)}
                    >
                      {z.zip}
                    </button>
                  </td>
                  <td>{z.city}</td>
                  <td className="num">
                    {z.type === "po" ? (
                      <span className="subtle">PO Box</span>
                    ) : z.pop === null ? (
                      "–"
                    ) : (
                      formatCount(z.pop)
                    )}
                  </td>
                </tr>
              );
            })}
            {p.rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="empty">
                  {p.emptyText}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {p.rows.length > limit ? (
          <button
            type="button"
            className="btn sm more-btn"
            onClick={() =>
              setMore({ of: p.rows, limit: limit + TABLE_PAGE_SIZE })
            }
          >
            Show more ({formatCount(p.rows.length - limit)} left)
          </button>
        ) : null}
      </div>
      <ExportBar
        exports={p.exports}
        label="Export the ZIP codes in view"
        labels={{ copy: "Copy ZIPs" }}
        notes={
          <p className="exports-note">
            Exports: the ZIP codes in view. Ad lists never include PO Box ZIPs.
          </p>
        }
      />
    </div>
  );
}
