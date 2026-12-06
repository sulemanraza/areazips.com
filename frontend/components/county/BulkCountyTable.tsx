"use client";

import { memo, useState, type ReactNode } from "react";
import { BulkLoadError } from "@/components/ui/BulkLoadError";
import {
  ColumnsMenu,
  useColumns,
  type ColumnOption,
} from "@/components/ui/ColumnsMenu";
import { formatCount } from "@/lib/search/totals";
import { BULK_LIMIT, COLUMNS_STORAGE_KEY, TABLE_PAGE_SIZE } from "@/lib/site";
import { formatShare, othersText } from "@/lib/us/county-shares";
import type { BulkCountyResult, BulkCountyRow } from "./useCountyTool";

type Props = {
  result: BulkCountyResult;
  status: string;
  /** The shared export bar (Excel / CSV / copy / map / share). */
  exportBar: ReactNode;
};

/** Always shown: ZIP, County, Share (keeps the map large). The rest on request. */
const OPTIONAL: readonly ColumnOption[] = [
  { id: "city", label: "City" },
  { id: "fips", label: "FIPS" },
  { id: "others", label: "Other counties" },
];

type RowProps = {
  r: BulkCountyRow;
  has: (id: string) => boolean;
  /** Cells a "not found" message spans (all but the ZIP). */
  span: number;
};

/** One table row: the county answer, or "not found" in place. */
const Row = memo(function Row({ r, has, span }: RowProps) {
  const a = r.answer;
  if (!r.record || !a) {
    return (
      <tr className="bad" data-zip={r.zip}>
        <td className="zip">{r.zip}</td>
        <td colSpan={span} className="line-err">
          Not found in the ZIP code data
        </td>
      </tr>
    );
  }
  return (
    <tr data-zip={r.zip} data-fips={a.county.fips}>
      <td className="zip">{r.zip}</td>
      {has("city") ? <td>{r.record.city}</td> : null}
      <td>{a.county.name}</td>
      {has("fips") ? <td className="zip">{a.county.fips}</td> : null}
      <td className="num">{a.share === null ? "–" : formatShare(a.share)}</td>
      {has("others") ? (
        <td className="others">
          <span title={a.others.length ? othersText(a.others) : undefined}>
            {a.others.length ? othersText(a.others) : "–"}
          </span>
        </td>
      ) : null}
    </tr>
  );
});

/** Bulk county lookup: one row per ZIP (not found in place), invalid pieces, exports. */
export function BulkCountyTable({ result, status, exportBar }: Props) {
  const [more, setMore] = useState({ of: result, limit: TABLE_PAGE_SIZE });
  const cols = useColumns(COLUMNS_STORAGE_KEY.county, OPTIONAL);
  const width = 3 + cols.shown.length;
  const limit = more.of === result ? more.limit : TABLE_PAGE_SIZE;
  const rows = result?.rows ?? [];
  const ok = rows.filter((r) => r.record).length;
  const missing = rows.length - ok;
  const invalid = result?.invalid ?? [];
  return (
    <div
      className="bulk-out"
      data-status={status}
      data-rows={ok}
      data-missing={missing}
      data-invalid={invalid.length}
    >
      <div className="bulk-head">
        <p className="bulk-sum" aria-live="polite">
          <b>{formatCount(ok)}</b> ZIP code{ok === 1 ? "" : "s"} found
          {missing ? ` · ${formatCount(missing)} not found` : ""}
          {result?.truncated
            ? ` · only the first ${formatCount(BULK_LIMIT)} ZIP codes were used`
            : ""}
        </p>
        <ColumnsMenu options={OPTIONAL} has={cols.has} onToggle={cols.toggle} />
      </div>
      {invalid.length ? (
        <p
          className="line-err bulk-invalid"
          data-invalid-list={invalid.join(" ")}
        >
          Not ZIP codes (skipped): {invalid.slice(0, 20).join(", ")}
          {invalid.length > 20
            ? ` and ${formatCount(invalid.length - 20)} more`
            : ""}
        </p>
      ) : null}
      {status === "error" ? <BulkLoadError hasOldRows={!!rows.length} /> : null}
      <div className="tbl-wrap">
        <table aria-label="County lookup results">
          <thead>
            <tr>
              <th scope="col">ZIP</th>
              {cols.has("city") ? <th scope="col">City</th> : null}
              <th scope="col">County</th>
              {cols.has("fips") ? <th scope="col">FIPS</th> : null}
              <th scope="col" className="num">
                Share
              </th>
              {cols.has("others") ? <th scope="col">Other counties</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <Row key={r.zip} r={r} has={cols.has} span={width - 1} />
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={width} className="empty">
                  {status === "loading"
                    ? "Looking up…"
                    : "Paste ZIP codes and press “Look up all”."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {rows.length > limit ? (
          <button
            type="button"
            className="btn sm more-btn"
            onClick={() =>
              setMore({ of: result, limit: limit + TABLE_PAGE_SIZE })
            }
          >
            Show more ({formatCount(rows.length - limit)} left)
          </button>
        ) : null}
      </div>
      {exportBar}
    </div>
  );
}
