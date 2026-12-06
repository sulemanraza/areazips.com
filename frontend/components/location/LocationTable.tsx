"use client";

import { useState, type ReactNode } from "react";
import {
  ColumnsMenu,
  useColumns,
  type ColumnOption,
} from "@/components/ui/ColumnsMenu";
import { Icon } from "@/components/ui/Icon";
import { LABELS } from "@/lib/data/country";
import type { LocRow, LocSortKey } from "@/lib/search/location-list";
import { formatCount } from "@/lib/search/totals";
import { COLUMNS_STORAGE_KEY, TABLE_PAGE_SIZE } from "@/lib/site";
import { LocationRow } from "./LocationRow";
import type { LocSort } from "./useLocationTool";

/** ZIP, County and Population are always shown; the rest on request. */
const OPTIONAL: readonly ColumnOption[] = [
  { id: "city", label: LABELS.place },
  { id: "type", label: "Type" },
  { id: "land", label: "Land (sq mi)" },
  { id: "miles", label: "Miles" },
];
/** Shown until the user picks: state pages need the city, city pages the land. */
const DEFAULTS = {
  state: ["city", "miles"],
  city: ["land", "miles"],
} as const;

type Col = { key: LocSortKey; label: string; num?: boolean; title?: string };

type Props = {
  kind: "state" | "city";
  /** The sorted, filtered rows. */
  rows: readonly LocRow[];
  sort: LocSort;
  onSort: (s: LocSort) => void;
  /** "Houston" – the miles column's title. */
  centerLabel: string | null;
  hudVersion: string;
  selected: string | null;
  hoverZip: string | null;
  onHover: (zip: string | null) => void;
  onSelect: (zip: string) => void;
  /** "ready" once the full list is loaded (tests wait for it). */
  status: "loading" | "ready" | "error";
  /** Shown in the empty table (loading, error, no match). */
  emptyText: string;
  /** Line above the table: "2,600 ZIP codes". */
  summary: ReactNode;
  exportBar: ReactNode;
};

/** The page's ZIP list: sortable columns, Columns menu, "Show more", export bar. */
export function LocationTable(p: Props) {
  const options = p.centerLabel
    ? OPTIONAL
    : OPTIONAL.filter((o) => o.id !== "miles");
  const cols = useColumns(
    COLUMNS_STORAGE_KEY[p.kind],
    options,
    DEFAULTS[p.kind],
  );
  const [more, setMore] = useState({ of: p.rows, limit: TABLE_PAGE_SIZE });
  const limit = more.of === p.rows ? more.limit : TABLE_PAGE_SIZE;
  const columns: Col[] = [
    { key: "zip", label: LABELS.postalCodeShort },
    ...(cols.has("city")
      ? [{ key: "city" as const, label: LABELS.place }]
      : []),
    { key: "county", label: LABELS.subregion },
    ...(cols.has("type") ? [{ key: "type" as const, label: "Type" }] : []),
    ...(cols.has("land")
      ? [
          {
            key: "land" as const,
            label: "Sq mi",
            num: true,
            title: "Land area, square miles",
          },
        ]
      : []),
    {
      key: "pop",
      label: "People",
      num: true,
      title: "ZCTA population estimate",
    },
    ...(cols.has("miles")
      ? [
          {
            key: "miles" as const,
            label: "Mi",
            num: true,
            title: `Miles from ${p.centerLabel}`,
          },
        ]
      : []),
  ];
  const [key, dir] = p.sort;
  return (
    <div
      className="bulk-out loclist"
      data-rows={p.rows.length}
      data-status={p.status}
    >
      <div className="bulk-head">
        <p className="bulk-sum" aria-live="polite">
          {p.summary}
        </p>
        <ColumnsMenu options={options} has={cols.has} onToggle={cols.toggle} />
      </div>
      <div className="tbl-wrap">
        <table aria-labelledby="loc-tab-list">
          <thead>
            <tr>
              {columns.map((c) => {
                const on = key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={c.num ? "num" : undefined}
                    title={c.title}
                    aria-sort={
                      on ? (dir > 0 ? "ascending" : "descending") : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        p.onSort([
                          c.key,
                          on ? (-dir as 1 | -1) : c.num ? -1 : 1,
                        ])
                      }
                    >
                      {c.label}
                      {on ? (
                        <Icon
                          name={dir > 0 ? "sort-up" : "sort-down"}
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
            {p.rows.slice(0, limit).map((r) => (
              <LocationRow
                key={r.zip}
                r={r}
                has={cols.has}
                sel={r.zip === p.selected}
                hl={r.zip === p.hoverZip}
                hudVersion={p.hudVersion}
                onHover={p.onHover}
                onSelect={p.onSelect}
              />
            ))}
            {p.rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="empty">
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
      {p.exportBar}
    </div>
  );
}
