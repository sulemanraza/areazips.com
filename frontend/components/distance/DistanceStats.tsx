import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import {
  bearingDegrees,
  compassPoint,
  distanceMiles,
  fromMiles,
} from "@/lib/search/geo";
import { formatCount, formatDecimal } from "@/lib/search/totals";
import type { DistanceTool } from "./useDistanceTool";

const DASH = "–";

/** Distance stats: miles | km | direction | from → to; bulk: lines, shortest, longest, From. */
export function DistanceStats({ t }: { t: DistanceTool }) {
  let items: Stat[];
  if (t.mode === "single") {
    const r = t.single;
    const mi = r ? distanceMiles(r.from.point, r.to.point) : null;
    items = [
      { label: "Miles", value: mi === null ? DASH : formatDecimal(mi) },
      {
        label: "Kilometers",
        value: mi === null ? DASH : formatDecimal(fromMiles(mi, "km")),
      },
      {
        label: "Direction",
        value: r
          ? compassPoint(bearingDegrees(r.from.point, r.to.point))
          : DASH,
        text: true,
      },
      {
        label: "From → To",
        value: r ? `${r.from.label} → ${r.to.label}` : DASH,
        text: true,
      },
    ];
  } else {
    const miles = (t.bulk?.rows ?? []).flatMap((r) =>
      r.miles === null ? [] : [r.miles],
    );
    const mi = (n: number) => `${formatDecimal(n)} mi`;
    items = [
      { label: "Distances", value: formatCount(miles.length) },
      {
        label: "Shortest",
        value: miles.length ? mi(Math.min(...miles)) : DASH,
      },
      { label: "Longest", value: miles.length ? mi(Math.max(...miles)) : DASH },
      { label: "From (single lines)", value: t.bulkFrom || DASH, text: true },
    ];
  }
  return <StatsBar items={items} label="Distance figures" />;
}
