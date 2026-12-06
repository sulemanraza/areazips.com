"use client";

import { useCallback, useMemo } from "react";
import { fromMiles } from "@/lib/search/geo";
import { formatDecimal } from "@/lib/search/totals";
import type { BulkResult } from "./useDistanceTool";

/**
 * Hover card of a numbered line marker on the bulk distance map:
 * "Line 3 · 77002 → 99501", the "To" city and the distance in mi and km.
 */
export function useLineTooltip(bulk: BulkResult) {
  const byLine = useMemo(
    () => new Map((bulk?.rows ?? []).map((r) => [r.line, r])),
    [bulk],
  );
  return useCallback(
    (n: number) => {
      const r = byLine.get(n);
      if (!r || r.miles === null || !r.toRecord) return null;
      return (
        <>
          <b>Line {n}</b> · {r.from} → {r.to}
          <br />
          {r.toRecord.city}, {r.toRecord.state}
          <br />
          {formatDecimal(r.miles)} mi ·{" "}
          {formatDecimal(fromMiles(r.miles, "km"))} km
        </>
      );
    },
    [byLine],
  );
}
