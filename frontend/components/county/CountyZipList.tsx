"use client";

import type { ReactNode } from "react";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";

type Props = {
  county: string;
  zips: readonly ZipRecord[];
  /** Look a ZIP up (a click on a chip). */
  onPickZip: (zip: string) => void;
  /** The shared export bar (Excel / CSV / copy of this list). */
  exportBar: ReactNode;
};

/** "Other ZIPs in …" tab: every ZIP whose main county is this one, as clickable chips. */
export function CountyZipList({ county, zips, onPickZip, exportBar }: Props) {
  return (
    <div className="county-zips" data-count={zips.length}>
      <div className="county-zips-body">
        {zips.length ? (
          <>
            <p className="hint">
              {formatCount(zips.length)} other ZIP code
              {zips.length === 1 ? "" : "s"} whose main county is {county}.
              Click one to look it up.
            </p>
            <ul className="ziplist" aria-label={`Other ZIP codes in ${county}`}>
              {zips.map((o) => (
                <li key={o.zip}>
                  <a
                    href={`?zip=${o.zip}`}
                    data-zip={o.zip}
                    onClick={(e) => {
                      e.preventDefault();
                      onPickZip(o.zip);
                    }}
                  >
                    {o.zip}
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="hint">
            No other ZIP code has {county} as its main county.
          </p>
        )}
      </div>
      {exportBar}
    </div>
  );
}
