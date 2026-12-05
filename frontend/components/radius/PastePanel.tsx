"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { DATA_ERROR, lookupZips } from "@/lib/data";
import type { Unit } from "@/lib/geo";
import { nearestCenter, type ZipRecord } from "@/lib/inclusion";
import { BULK_LIMIT } from "@/lib/site";
import { distanceHeader, formatCount, formatDistance } from "@/lib/totals";
import { parseZipList } from "@/lib/zip-input";
import type { ResolvedCenter } from "./useZipSearch";

type Props = {
  /** Centers of the radius search (point + field text). */
  centers: readonly ResolvedCenter[];
  unit: Unit;
};

type Row = {
  zip: string;
  record: ZipRecord | null;
  center: string;
  miles: number | null;
};
type Result = {
  rows: Row[];
  invalid: number;
  truncated: boolean;
  missing: number;
};

/** Paste a ZIP list → distance from each ZIP to the nearest center of the radius search. */
export function PastePanel({ centers, unit }: Props) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    const list = parseZipList(text);
    if (!list.zips.length) {
      setResult(null);
      setError("No 5-digit ZIP codes found.");
      return;
    }
    try {
      const found = await lookupZips(list.zips);
      const rows = list.zips.map((zip): Row => {
        const record = found.get(zip) ?? null;
        const near = record
          ? nearestCenter(
              record,
              centers.map((c) => c.point),
            )
          : null;
        return {
          zip,
          record,
          center: near ? centers[near.centerIndex].label : "–",
          miles: near?.miles ?? null,
        };
      });
      setError(null);
      setResult({
        rows,
        invalid: list.invalid.length,
        truncated: list.truncated,
        missing: rows.filter((r) => !r.record).length,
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
      <textarea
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
      {result ? <PasteResult result={result} unit={unit} /> : null}
    </div>
  );
}

function PasteResult({ result, unit }: { result: Result; unit: Unit }) {
  const notes = [
    result.truncated
      ? `Only the first ${formatCount(BULK_LIMIT)} were used.`
      : "",
    result.missing ? `${result.missing} not found.` : "",
    result.invalid ? `Not a ZIP code: ${result.invalid}.` : "",
  ].filter(Boolean);
  return (
    <div className="paste-out">
      <p className="hint" role="status">
        {result.rows.length} ZIP codes checked. {notes.join(" ")}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">ZIP</th>
            <th scope="col">City</th>
            <th scope="col">Nearest center</th>
            <th scope="col" className="num">
              {distanceHeader(unit)}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.zip}>
              <td className="zip">{r.zip}</td>
              {r.record ? (
                <>
                  <td>
                    {r.record.city}, {r.record.state}
                  </td>
                  <td>{r.center}</td>
                  <td className="num">
                    {r.miles === null ? "–" : formatDistance(r.miles, unit)}
                  </td>
                </>
              ) : (
                <td colSpan={3} className="muted">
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
