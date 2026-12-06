import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import {
  bearingDegrees,
  compassPoint,
  distanceMiles,
  fromMiles,
} from "@/lib/search/geo";
import { formatCount, formatDecimal } from "@/lib/search/totals";
import type { DistanceRow } from "@/lib/search/distance-bulk";
import type { DistanceTool } from "./useDistanceTool";

/** Count, shortest and longest of the lines with a distance (one pass). */
function milesSpan(rows: readonly DistanceRow[]) {
  let count = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const r of rows) {
    if (r.miles === null) continue;
    count++;
    min = Math.min(min, r.miles);
    max = Math.max(max, r.miles);
  }
  return { count, min, max };
}

/** Distance stats: miles | km | direction | from → to; bulk: lines, shortest, longest, From. */
export function DistanceStats({ t }: { t: DistanceTool }) {
  let items: Stat[];
  if (t.mode === "single") {
    const r = t.single;
    const mi = r ? distanceMiles(r.from.point, r.to.point) : null;
    items = [
      {
        label: "Miles",
        value: mi === null ? null : formatDecimal(mi),
        unit: "mi",
      },
      {
        label: "Kilometers",
        value: mi === null ? null : formatDecimal(fromMiles(mi, "km")),
        unit: "km",
      },
      {
        label: "Direction",
        value: r
          ? compassPoint(bearingDegrees(r.from.point, r.to.point))
          : null,
        text: true,
      },
      {
        label: "From → To",
        value: r ? `${r.from.label} → ${r.to.label}` : null,
        text: true,
      },
    ];
  } else {
    const s = milesSpan(t.bulk?.rows ?? []);
    const mi = (n: number) => `${formatDecimal(n)} mi`;
    items = [
      { label: "Distances", value: formatCount(s.count) },
      { label: "Shortest", value: s.count ? mi(s.min) : null },
      { label: "Longest", value: s.count ? mi(s.max) : null },
      { label: "From (single lines)", value: t.bulkFrom || null, text: true },
    ];
  }
  return <StatsBar items={items} label="Distance figures" />;
}
