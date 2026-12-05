"use client";

import { memo, type Dispatch } from "react";
import { splitCountyName } from "@/lib/us/county-name";
import type { Unit } from "@/lib/search/geo";
import type { ZipHit } from "@/lib/search/inclusion";
import { hitColorClass } from "@/lib/search/search-view";
import type { ToolAction } from "@/lib/search/tool-state";
import { formatDistance } from "@/lib/search/totals";

type Props = {
  hit: ZipHit;
  off: boolean;
  /** Highlighted (hover on the map or the row). */
  hl: boolean;
  unit: Unit;
  colors: readonly number[] | null;
  dispatch: Dispatch<ToolAction>;
  onShowZip: (zip: string) => void;
  onHover: (zip: string | null) => void;
};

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
 * One results row. Memoized: hovering a ZIP re-renders only the two rows whose
 * highlight changes, not the whole table (needs stable callbacks from the owner).
 */
export const ResultRow = memo(function ResultRow({
  hit,
  off,
  hl,
  unit,
  colors,
  dispatch,
  onShowZip,
  onHover,
}: Props) {
  const z = hit.zip;
  const cls = [off ? "off" : "", hl ? "hl" : ""].filter(Boolean).join(" ");
  return (
    <tr
      data-zip={z.zip}
      className={cls || undefined}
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
          className={`cdot ${hitColorClass(hit, colors)}`}
          aria-hidden="true"
        />
        {formatDistance(hit.miles, unit)}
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
});
