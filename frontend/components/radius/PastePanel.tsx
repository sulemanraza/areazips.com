"use client";

import { NumberedTextarea } from "@/components/ui/NumberedTextarea";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { DATA_ERROR, lookupZips } from "@/lib/data/loaders";
import type { Unit } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { centerName, pasteRows } from "@/lib/search/search-view";
import { BULK_LIMIT } from "@/lib/site";
import {
  distanceHeader,
  formatCount,
  formatDistance,
} from "@/lib/search/totals";
import { parseZipList } from "@/lib/us/zip-input";
import type { ResolvedCenter } from "./useZipSearch";

type Props = {
  /** Centers of the radius search (point + field text). */
  centers: readonly ResolvedCenter[];
  unit: Unit;
};

/** What the lookup found; distances are worked out from the current centers on render. */
type Lookup = {
  zips: string[];
  found: Map<string, ZipRecord>;
  invalid: number;
  truncated: boolean;
  duplicates: number;
};

/** Paste a ZIP list → distance from each ZIP to the nearest center of the radius search. */
export function PastePanel({ centers, unit }: Props) {
  const [text, setText] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    const list = parseZipList(text);
    if (!list.zips.length) {
      setLookup(null);
      setError("No 5-digit ZIP codes found.");
      return;
    }
    try {
      const found = await lookupZips(list.zips);
      setError(null);
      setLookup({
        zips: list.zips,
        found,
        invalid: list.invalid.length,
        truncated: list.truncated,
        duplicates: list.duplicates,
      });
    } catch {
      setError(DATA_ERROR);
    }
  };

  return (
    <div className="paste-pane">
      <label className="cap" htmlFor="paste-in">
        ZIP codes (any separator, up to {formatCount(BULK_LIMIT)})
      </label>
      <NumberedTextarea
        id="paste-in"
        className="input"
        rows={6}
        placeholder="77005, 77401, 77584"
        value={text}
        aria-describedby="paste-hint"
        onChange={(e) => setText(e.target.value)}
      />
      <p className="hint" id="paste-hint">
        Distance is measured to the nearest center from the Radius search tab.
      </p>
      <button type="button" className="btn btn-brand w-full" onClick={check}>
        <Icon name="distance" size={16} />
        Check distances
      </button>
      {error ? (
        <p className="err" role="alert">
          {error}
        </p>
      ) : null}
      {lookup ? (
        <PasteResult lookup={lookup} centers={centers} unit={unit} />
      ) : null}
    </div>
  );
}

type ResultProps = {
  lookup: Lookup;
  centers: readonly ResolvedCenter[];
  unit: Unit;
};

function PasteResult({ lookup, centers, unit }: ResultProps) {
  const points = useMemo(() => centers.map((c) => c.point), [centers]);
  const rows = useMemo(
    () => pasteRows(lookup.zips, lookup.found, points),
    [lookup, points],
  );
  const missing = rows.filter((r) => !r.record).length;
  const multi = centers.length > 1;
  const nameOf = (i: number) =>
    centerName(centers[i].label, centers[i].fieldIndex);
  const notes = [
    lookup.truncated
      ? `Only the first ${formatCount(BULK_LIMIT)} were used.`
      : "",
    lookup.duplicates
      ? `${formatCount(lookup.duplicates)} repeated ${lookup.duplicates === 1 ? "ZIP" : "ZIPs"} skipped.`
      : "",
    missing ? `${missing} not found.` : "",
    lookup.invalid ? `Not a ZIP code: ${lookup.invalid}.` : "",
  ].filter(Boolean);
  return (
    <div className="paste-out">
      <p className="hint" role="status">
        {formatCount(rows.length)} ZIP codes checked
        {!multi && centers.length ? `, distance to ${nameOf(0)}` : ""}.{" "}
        {notes.join(" ")}
      </p>
      {/* The asked-for number right after the ZIP, so it never sits off to
          the right of the narrow panel (GUI audit #11); with 2+ centers the
          nearest one is a readable line under the city, never coordinates
          (GUI audit B: "Center 1 · 77002", "Map point 2"). */}
      <table>
        <thead>
          <tr>
            <th scope="col">ZIP</th>
            <th scope="col" className="num">
              {distanceHeader(unit)}
            </th>
            <th scope="col">City</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.zip}>
              <td className="zip">{r.zip}</td>
              {r.record ? (
                <>
                  <td className="num">
                    {r.miles === null ? "–" : formatDistance(r.miles, unit)}
                  </td>
                  <td>
                    {r.record.city}, {r.record.state}
                    {multi && r.centerIndex !== null ? (
                      <small className="paste-center">
                        <span
                          className={`cdot k${centers[r.centerIndex].fieldIndex}`}
                          aria-hidden="true"
                        />
                        {/* "Center 1" never splits; a break only after "·". */}
                        {nameOf(r.centerIndex).replace(/ (\d+)/, "\u00a0$1")}
                      </small>
                    ) : null}
                  </td>
                </>
              ) : (
                <td colSpan={2} className="muted">
                  Not found
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
