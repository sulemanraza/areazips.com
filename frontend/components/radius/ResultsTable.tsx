"use client";

import { formatCount, formatDistance } from "@/lib/totals";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
} from "react";
import { Icon } from "@/components/Icon";
import type { Unit } from "@/lib/geo";
import type { ZipHit, ZipType } from "@/lib/inclusion";
import { TABLE_PAGE_SIZE } from "@/lib/site";
import { sortHits, type SortDir, type SortKey } from "@/lib/sort-hits";
import type { ToolAction } from "@/lib/tool-state";
import { hitColorClass } from "@/lib/search-view";
import { splitCountyName } from "@/lib/county-name";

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
  /** ZIP under the mouse on the map or in the table: its row is highlighted. */
  hoverZip: string | null;
  onHover: (zip: string | null) => void;
};

/** `short` is shown on desktop (narrow column); the button's name stays the full label. */
const COLUMNS: { key: SortKey; label: string; short?: string }[] = [
  { key: "zip", label: "ZIP" },
  { key: "miles", label: "" },
  { key: "city", label: "City" },
  { key: "county", label: "County" },
  { key: "state", label: "State", short: "St" },
];

function columnLabels(key: SortKey, label: string, unit: Unit) {
  if (key !== "miles") return { full: label, short: undefined };
  return unit === "mi"
    ? { full: "Miles", short: "Mi" }
    : { full: "Km", short: undefined };
}

/** "Harris" + " County"; the ending is hidden on desktop (CSS .cty-end) to keep rows on one line. */
function CountyName({ name }: { name: string }) {
  const [base, end] = splitCountyName(name);
  return (
    <>
      {base}
      {end ? <span className="cty-end">{end}</span> : null}
    </>
  );
}

/**
 * Keep the highlighted row visible inside the table box (hover on the map),
 * by scrolling the box only – never the page.
 */
function useRowInView(
  wrap: RefObject<HTMLDivElement | null>,
  zip: string | null,
) {
  useEffect(() => {
    const box = wrap.current;
    const row = zip
      ? box?.querySelector<HTMLElement>(`tr[data-zip="${zip}"]`)
      : null;
    if (!box || !row) return;
    const head =
      box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const top = row.offsetTop - head;
    const bottom = row.offsetTop + row.offsetHeight - box.clientHeight;
    if (box.scrollTop > top) box.scrollTo({ top });
    else if (box.scrollTop < bottom) box.scrollTo({ top: bottom });
  }, [wrap, zip]);
}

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
  hoverZip,
  onHover,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  useRowInView(wrapRef, hoverZip);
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
    <div className="tbl-wrap" ref={wrapRef}>
      <table aria-label={`${what} in the search area`}>
        <thead>
          <tr>
            <th scope="col">
              {/* The label gives the small checkbox a 24×24 px click area. */}
              <label className="cb-hit">
                <input
                  type="checkbox"
                  checked={allOn}
                  disabled={!rows.length}
                  aria-label={`Include all ${what.toLowerCase()} in this list`}
                  onChange={(e) => toggleAll(e.target.checked)}
                />
              </label>
            </th>
            {COLUMNS.map((c) => {
              const on = sort[0] === c.key;
              const labels = columnLabels(c.key, c.label, unit);
              const full = labels.full;
              const short = c.short ?? labels.short;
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
                    aria-label={full}
                    onClick={() =>
                      setSort([c.key, on ? (-sort[1] as SortDir) : 1])
                    }
                  >
                    {short ? (
                      <>
                        <span className="th-full">{full}</span>
                        <span className="th-short">{short}</span>
                      </>
                    ) : (
                      full
                    )}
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
                data-zip={z.zip}
                className={
                  [off ? "off" : "", hoverZip === z.zip ? "hl" : ""]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onMouseEnter={() => onHover(z.zip)}
                onMouseLeave={() => onHover(null)}
              >
                <td>
                  <label className="cb-hit">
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
                  </label>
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
                <td>
                  <span className="clip" title={z.city}>
                    {z.city}
                  </span>
                </td>
                <td>
                  <span className="clip" title={z.county}>
                    <CountyName name={z.county} />
                  </span>
                </td>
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
