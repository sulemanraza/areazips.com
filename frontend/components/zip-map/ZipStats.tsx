import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  formatCount,
  formatDecimal,
  formatPopulation,
} from "@/lib/search/totals";

type Props = {
  /** The picked ZIP, or null: then the ZIPs in view are summed up. */
  record: ZipRecord | null;
  inView: readonly ZipRecord[];
  acsLabel: string;
};

const sqMi = (n: number | null) => (n === null ? "–" : formatDecimal(n));

/** ZIP map stats: the picked ZIP (ZIP · city | county | population | land), else the ZIPs in view. */
export function ZipStats({ record: z, inView, acsLabel }: Props) {
  let items: Stat[];
  if (z) {
    items = [
      { label: "ZIP code", value: `${z.zip} · ${z.city}`, text: true },
      { label: "County", value: `${z.county}, ${z.state}`, text: true },
      {
        label: "Population",
        value: z.pop === null ? "–" : formatCount(z.pop),
        note: `${acsLabel} estimate`,
      },
      { label: "Land area", value: sqMi(z.landSqMi), note: "sq mi" },
    ];
  } else {
    const pop = inView.reduce((sum, r) => sum + (r.pop ?? 0), 0);
    const land = inView.reduce((sum, r) => sum + (r.landSqMi ?? 0), 0);
    items = [
      { label: "ZIPs in view", value: formatCount(inView.length) },
      {
        label: "Counties",
        value: formatCount(new Set(inView.map((r) => r.countyFips)).size),
      },
      {
        label: "Population",
        value: inView.length ? formatPopulation(pop) : "–",
        note: `${acsLabel} estimate`,
      },
      {
        label: "Land area",
        value: inView.length ? formatCount(Math.round(land)) : "–",
        note: "sq mi",
      },
    ];
  }
  return <StatsBar items={items} label="ZIP code figures" />;
}
