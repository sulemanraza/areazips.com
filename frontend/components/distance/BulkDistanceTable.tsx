"use client";

import { useState } from "react";
import { BulkLoadError } from "@/components/ui/BulkLoadError";
import type { ReactNode } from "react";
import { fromMiles } from "@/lib/search/geo";
import { formatCount, formatDecimal } from "@/lib/search/totals";
import { BULK_LIMIT, TABLE_PAGE_SIZE } from "@/lib/site";
import type { BulkResult } from "./useDistanceTool";

type Props = {
  result: BulkResult;
  status: string;
  /** Line under the mouse here or on the map (shared, so both highlight it). */
  hoverLine: number | null;
  onHoverLine: (n: number | null) => void;
  /** The shared export bar (Excel / CSV / copy / picture / link). */
  exportBar: ReactNode;
};

/** Bulk distances: one row per line (problems in place), plus Excel / CSV / copy. */
export function BulkDistanceTable({
  result,
  status,
  hoverLine,
  onHoverLine,
  exportBar,
}: Props) {
  const [more, setMore] = useState({ of: result, limit: TABLE_PAGE_SIZE });
  const limit = more.of === result ? more.limit : TABLE_PAGE_SIZE;
  const rows = result?.rows ?? [];
  const ok = rows.filter((r) => r.miles !== null).length;
  const bad = rows.length - ok;
  return (
    <div
      className="bulk-out"
      data-status={status}
      data-rows={ok}
      data-problems={bad}
    >
      <p className="bulk-sum" aria-live="polite">
        <b>{formatCount(ok)}</b> distance{ok === 1 ? "" : "s"}
        {bad
          ? ` · ${formatCount(bad)} line${bad === 1 ? "" : "s"} with a problem`
          : ""}
        {result?.truncated
          ? ` · only the first ${formatCount(BULK_LIMIT)} lines were used`
          : ""}
      </p>
      {status === "error" ? <BulkLoadError hasOldRows={!!rows.length} /> : null}
      <div className="tbl-wrap">
        <table aria-label="Bulk distance results">
          <thead>
            <tr>
              <th scope="col">Line</th>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">City</th>
              <th scope="col" className="num">
                Mi
              </th>
              <th scope="col" className="num">
                Km
              </th>
              <th scope="col">Direction</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) =>
              r.miles === null ? (
                <tr key={r.line} className="bad" data-line={r.line}>
                  <td className="num">{r.line}</td>
                  <td className="zip">{r.from ?? "–"}</td>
                  <td className="zip">{r.to ?? "–"}</td>
                  <td colSpan={4} className="line-err">
                    {r.error}
                  </td>
                </tr>
              ) : (
                <tr
                  key={r.line}
                  data-line={r.line}
                  className={r.line === hoverLine ? "hl" : undefined}
                  onMouseEnter={() => onHoverLine(r.line)}
                  onMouseLeave={() => onHoverLine(null)}
                >
                  <td className="num">{r.line}</td>
                  <td className="zip">{r.from}</td>
                  <td className="zip">{r.to}</td>
                  <td>
                    {r.toRecord!.city}, {r.toRecord!.state}
                  </td>
                  <td className="num">{formatDecimal(r.miles)}</td>
                  <td className="num">
                    {formatDecimal(fromMiles(r.miles, "km"))}
                  </td>
                  <td>{r.direction ?? "–"}</td>
                </tr>
              ),
            )}
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="empty">
                  {status === "loading"
                    ? "Calculating…"
                    : "Paste ZIP codes and press “Calculate all”."}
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
