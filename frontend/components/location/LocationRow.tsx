"use client";

import { memo } from "react";
import type { LocRow } from "@/lib/search/location-list";
import { formatCount, formatDecimal } from "@/lib/search/totals";
import { formatShare } from "@/lib/us/county-shares";
import { splitCountyName } from "@/lib/us/county-name";

type RowProps = {
  r: LocRow;
  has: (id: string) => boolean;
  sel: boolean;
  hl: boolean;
  hudVersion: string;
  onHover: (zip: string | null) => void;
  onSelect: (zip: string) => void;
};

/**
 * County cell: "Harris", plus the HUD share when the ZIP is split. A long
 * name ends with "…"; the share is never cut ("69.4%").
 */
function countyCell(r: LocRow, hud: string) {
  const short = splitCountyName(r.county)[0];
  const title =
    r.share === null
      ? r.county
      : `${r.county}: ${formatShare(r.share)} of addresses (HUD ${hud}); also ${r.others}`;
  return (
    <span className="cty" title={title}>
      <span className="cty-name">{short}</span>
      {r.share === null ? null : (
        <small className="share">{formatShare(r.share)}</small>
      )}
    </span>
  );
}

/** One row of the location list (memo: hover / select re-render only changed rows). */
export const LocationRow = memo(function LocationRow({
  r,
  has,
  sel,
  hl,
  ...p
}: RowProps) {
  const po = r.type === "po";
  const cls = `${sel ? "sel" : ""} ${hl ? "hl" : ""}`.trim();
  return (
    <tr
      data-zip={r.zip}
      data-type={r.type}
      className={cls || undefined}
      onMouseEnter={() => p.onHover(r.zip)}
      onMouseLeave={() => p.onHover(null)}
    >
      <td>
        <button
          type="button"
          className="zip-btn zip"
          aria-pressed={sel}
          onClick={() => p.onSelect(r.zip)}
        >
          {r.zip}
        </button>
      </td>
      {has("city") ? <td className="cut">{r.city}</td> : null}
      <td>{countyCell(r, p.hudVersion)}</td>
      {has("type") ? <td>{po ? "PO Box" : "Area"}</td> : null}
      {has("land") ? (
        <td className="num">
          {r.landSqMi === null ? "–" : formatDecimal(r.landSqMi)}
        </td>
      ) : null}
      <td className="num">
        {po ? (
          <span className="subtle">PO Box</span>
        ) : r.pop === null ? (
          "–"
        ) : (
          formatCount(r.pop)
        )}
      </td>
      {has("miles") ? (
        <td className="num">
          {r.miles === null ? "–" : formatDecimal(r.miles)}
        </td>
      ) : null}
    </tr>
  );
});
