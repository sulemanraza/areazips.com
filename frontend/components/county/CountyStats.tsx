import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import { formatCount } from "@/lib/search/totals";
import type { CountyTool } from "./useCountyTool";

const DASH = "–";

/** County stats: county · state | FIPS | ZIP · city | split; bulk: found, counties, split ZIPs, not found. */
export function CountyStats({ t }: { t: CountyTool }) {
  let items: Stat[];
  if (t.mode === "single") {
    const r = t.result;
    const others = r?.answer.others.length ?? 0;
    items = [
      {
        label: "County",
        value: r ? `${r.answer.county.name}, ${r.record.state}` : DASH,
        text: true,
      },
      { label: "FIPS", value: r?.answer.county.fips ?? DASH },
      {
        label: "ZIP code",
        value: r ? `${r.record.zip} · ${r.record.city}` : DASH,
        text: true,
      },
      {
        label: "Split",
        value: !r ? DASH : others ? `Yes · ${others + 1} counties` : "No",
        text: true,
      },
    ];
  } else {
    const rows = t.bulk?.rows ?? [];
    const found = rows.filter((r) => r.answer);
    items = [
      { label: "ZIPs found", value: formatCount(found.length) },
      {
        label: "Counties",
        value: formatCount(
          new Set(found.map((r) => r.answer!.county.fips)).size,
        ),
      },
      {
        label: "Split ZIPs",
        value: formatCount(found.filter((r) => r.answer!.others.length).length),
      },
      { label: "Not found", value: formatCount(rows.length - found.length) },
    ];
  }
  return <StatsBar items={items} label="County figures" />;
}
