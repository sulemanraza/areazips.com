"use client";

import { useState, type ReactNode } from "react";
import { BulkLoadError } from "@/components/ui/BulkLoadError";
import {
  ColumnsMenu,
  useColumns,
  type ColumnOption,
} from "@/components/ui/ColumnsMenu";
import { fromMiles } from "@/lib/search/geo";
import type { DistanceRow } from "@/lib/search/distance-bulk";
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

/** Always shown: Line, To, Miles, Direction (keeps the map large). The rest on request. */
const OPTIONAL: readonly ColumnOption[] = [
  { id: "from", label: "From" },
  { id: "city", label: "City" },
  { id: "km", label: "Km" },
];
const NONE: readonly string[] = [];

type RowProps = {
  r: DistanceRow;
  has: (id: string) => boolean;
  hl: boolean;
  onHoverLine: (n: number | null) => void;
};

/** One line: the distance, or its problem in place. */
function Row({ r, has, hl, onHoverLine }: RowProps) {
  if (r.miles === null) {
    const span = 2 + Number(has("city")) + Number(has("km"));
    return (
      <tr className="bad" data-line={r.line}>
        <td className="num">{r.line}</td>
        {has("from") ? <td className="zip">{r.from ?? "–"}</td> : null}
        <td className="zip">{r.to ?? "–"}</td>
        <td colSpan={span} className="line-err">
          {r.error}
        </td>
      </tr>
    );
  }
  return (
    <tr
      data-line={r.line}
      className={hl ? "hl" : undefined}
      onMouseEnter={() => onHoverLine(r.line)}
      onMouseLeave={() => onHoverLine(null)}
    >
      <td className="num">{r.line}</td>
      {has("from") ? <td className="zip">{r.from}</td> : null}
      <td className="zip">{r.to}</td>
      {has("city") ? (
        <td>
          {r.toRecord!.city}, {r.toRecord!.state}
        </td>
      ) : null}
      <td className="num">{formatDecimal(r.miles)}</td>
      {has("km") ? (
        <td className="num">{formatDecimal(fromMiles(r.miles, "km"))}</td>
      ) : null}
      <td>{r.direction ?? "–"}</td>
    </tr>
  );
}

/** Bulk distances: one row per line (problems in place), columns menu, exports. */
export function BulkDistanceTable({
  result,
  status,
  hoverLine,
  onHoverLine,
  exportBar,
}: Props) {
  const [more, setMore] = useState({ of: result, limit: TABLE_PAGE_SIZE });
  const cols = useColumns("az-cols-distance", OPTIONAL, NONE);
  const limit = more.of === result ? more.limit : TABLE_PAGE_SIZE;
  const rows = result?.rows ?? [];
  const ok = rows.filter((r) => r.miles !== null).length;
  const bad = rows.length - ok;
  const width = 4 + cols.shown.length;
  return (
    <div
      className="bulk-out"
      data-status={status}
      data-rows={ok}
      data-problems={bad}
    >
      <div className="bulk-head">
        <p className="bulk-sum" aria-live="polite">
          <b>{formatCount(ok)}</b> distance{ok === 1 ? "" : "s"}
          {bad
            ? ` · ${formatCount(bad)} line${bad === 1 ? "" : "s"} with a problem`
            : ""}
          {result?.truncated
            ? ` · only the first ${formatCount(BULK_LIMIT)} lines were used`
            : ""}
        </p>
        <ColumnsMenu options={OPTIONAL} has={cols.has} onToggle={cols.toggle} />
      </div>
      {status === "error" ? <BulkLoadError hasOldRows={!!rows.length} /> : null}
      <div className="tbl-wrap">
        <table aria-label="Bulk distance results" data-cols={width}>
          <thead>
            <tr>
              <th scope="col">Line</th>
              {cols.has("from") ? <th scope="col">From</th> : null}
              <th scope="col">To</th>
              {cols.has("city") ? <th scope="col">City</th> : null}
              <th scope="col" className="num">
                Mi
              </th>
              {cols.has("km") ? (
                <th scope="col" className="num">
                  Km
                </th>
              ) : null}
              <th scope="col">Direction</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <Row
                key={r.line}
                r={r}
                has={cols.has}
                hl={r.line === hoverLine}
                onHoverLine={onHoverLine}
              />
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={width} className="empty">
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
