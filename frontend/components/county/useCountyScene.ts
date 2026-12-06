"use client";

import { useMemo } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { loadDetailForPrefixes, loadDetailIndex } from "@/lib/data/loaders";
import {
  countyBulkScene,
  countySingleScene,
  shapePrefixes,
} from "@/lib/map/county-scene";
import { DETAIL_MAX_KB } from "@/lib/site";
import type { CountyTool as Tool } from "./useCountyTool";

/** Counties shown for a looked-up ZIP: main county first, then the others it reaches. */
function countiesOf(r: NonNullable<Tool["result"]>) {
  return [r.answer.county, ...r.answer.others];
}

/**
 * Detailed shapes of only the ZIP3 chunks the shown counties need (index +
 * a few ~30 KB files, within DETAIL_MAX_KB), loaded in idle time once the map
 * is in view. Until then the map shows the ZIPs as dots.
 */
async function loadCountyShapes(r: NonNullable<Tool["result"]>) {
  const index = await loadDetailIndex();
  const sizes = Object.fromEntries(
    Object.entries(index).map(([p, e]) => [p, e[4]]),
  );
  // Same ZIPs as countySingleScene draws: the counties' ZIPs and the looked-up one.
  const fips = new Set(countiesOf(r).map((c) => c.fips));
  const zips = r.stateZips.filter(
    (z) => fips.has(z.countyFips) || z.zip === r.record.zip,
  );
  return loadDetailForPrefixes(
    shapePrefixes(zips, r.record.zip, sizes, DETAIL_MAX_KB),
  );
}

/** Scene of the current mode: the looked-up ZIP's counties, or the bulk points. */
export function useCountyScene(t: Tool, mapInView: boolean) {
  const single = t.mode === "single";
  const r = t.result;
  const key =
    single && r && mapInView
      ? `${r.record.zip}|${countiesOf(r)
          .map((c) => c.fips)
          .join(",")}`
      : null;
  const shapes = useAsyncValue(key, () => loadCountyShapes(r!), {
    idle: true,
  });
  return useMemo(() => {
    if (single) {
      if (!r) return countyBulkScene([], "");
      return countySingleScene(
        r.record,
        countiesOf(r),
        r.stateZips,
        shapes.value,
      );
    }
    const found = (t.bulk?.rows ?? []).flatMap((row) =>
      row.record && row.answer
        ? [{ record: row.record, county: row.answer.county }]
        : [],
    );
    return countyBulkScene(found, String(t.bulk?.run ?? 0));
  }, [single, r, t.bulk, shapes.value]);
}
