"use client";

import { useState } from "react";
import { BulkLoadError } from "@/components/ui/BulkLoadError";
import { TableExportBar } from "@/components/ui/TableExportBar";
import type { TableExports } from "@/components/ui/useTableExports";
import { formatCount } from "@/lib/search/totals";
import { BULK_LIMIT, TABLE_PAGE_SIZE } from "@/lib/site";
import { formatShare, othersText } from "@/lib/us/county-shares";
import type { BulkCountyResult, BulkCountyRow } from "./useCountyTool";

type Props = {
  result: BulkCountyResult;
  status: string;
  exports: TableExports;
};

/** One table row: the county answer, or "not found" in place. */
function Row({ r }: { r: BulkCountyRow }) {
  const a = r.answer;
  if (!r.record || !a) {
    return (
      <tr className="bad" data-zip={r.zip}>
        <td className="zip">{r.zip}</td>
        <td colSpan={5} className="line-err">
          Not found in the ZIP code data
        </td>
      </tr>
    );
  }
  return (
    <tr data-zip={r.zip} data-fips={a.county.fips}>
      <td className="zip">{r.zip}</td>
      <td>{r.record.city}</td>
      <td>{a.county.name}</td>
      <td className="zip">{a.county.fips}</td>
      <td className="num">{a.share === null ? "–" : formatShare(a.share)}</td>
      <td className="others">{a.others.length ? othersText(a.others) : "–"}</td>
    </tr>
  );
}

/** Bulk county lookup: one row per ZIP (not found in place), invalid pieces, exports. */
export function BulkCountyTable({ result, status, exports }: Props) {
  const [more, setMore] = useState({ of: result, limit: TABLE_PAGE_SIZE });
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
      <p className="bulk-sum" aria-live="polite">
        <b>{formatCount(ok)}</b> ZIP code{ok === 1 ? "" : "s"} found
        {missing ? ` · ${formatCount(missing)} not found` : ""}
        {result?.truncated
          ? ` · only the first ${formatCount(BULK_LIMIT)} ZIP codes were used`
          : ""}
      </p>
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
        <table aria-label="County lookup results" className="ctable">
          <thead>
            <tr>
              <th scope="col">ZIP</th>
              <th scope="col">City</th>
              <th scope="col">County</th>
              <th scope="col">FIPS</th>
              <th scope="col" className="num">
                Share
              </th>
              <th scope="col">Other counties</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <Row key={r.zip} r={r} />
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={6} className="empty">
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
      <TableExportBar
        exports={exports}
        label="Download the county lookup"
        note="Share = share of the ZIP’s addresses in its main county (HUD). ZIP and FIPS stay text in Excel."
      />
    </div>
  );
}
