"use client";

import { useMemo } from "react";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { loadDetailForPrefixes } from "@/lib/data/loaders";
import { distanceScene, type DistancePair } from "@/lib/map/distance-scene";
import { distanceMiles, fromMiles, type Unit } from "@/lib/search/geo";
import { formatDecimal } from "@/lib/search/totals";
import type { DistanceTool } from "./useDistanceTool";

/**
 * The distance map's scene: one pair with its label (and the two ZIP shapes,
 * loaded in idle time once the map is near the screen), or every bulk line
 * with its table line number.
 */
export function useDistanceScene(
  t: DistanceTool,
  unit: Unit,
  mapInView: boolean,
) {
  const single = t.mode === "single";
  const pairs = useMemo<DistancePair[]>(() => {
    if (single) {
      const r = t.single;
      if (!r) return [];
      const mi = distanceMiles(r.from.point, r.to.point);
      return [
        {
          from: r.from,
          to: r.to,
          label: `${formatDecimal(fromMiles(mi, unit))} ${unit}`,
        },
      ];
    }
    return (t.bulk?.rows ?? []).flatMap((r) =>
      r.fromRecord && r.toRecord
        ? [
            {
              from: { point: r.fromRecord, record: r.fromRecord },
              to: { point: r.toRecord, record: r.toRecord },
              label: null,
              n: r.line,
            },
          ]
        : [],
    );
  }, [single, t.single, t.bulk, unit]);

  // Detailed shapes of the two ZIPs (two small ZIP3 files), loaded in idle time.
  const prefixes = single
    ? [
        ...new Set(
          pairs
            .flatMap((p) => [p.from.record, p.to.record])
            .flatMap((r) => (r?.type === "area" ? [r.zip.slice(0, 3)] : [])),
        ),
      ]
    : [];
  // Only once the map is near the screen (phones: below the result).
  const shapeKey =
    mapInView && prefixes.length ? prefixes.sort().join(",") : null;
  const shapes = useAsyncValue(
    shapeKey,
    () => loadDetailForPrefixes(prefixes),
    { idle: true },
  );

  const key = single
    ? `s|${t.single?.from.label}|${t.single?.to.label}`
    : `b|${t.bulk?.run ?? 0}`;
  const lineScene = useMemo(
    () => distanceScene(pairs, single ? shapes.value : null, key),
    [pairs, single, shapes.value, key],
  );
  return lineScene;
}
