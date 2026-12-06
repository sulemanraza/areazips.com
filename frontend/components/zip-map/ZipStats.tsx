import { useMemo } from "react";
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

/** Sums over the ZIPs in view (one pass; the list can hold thousands). */
function inViewTotals(inView: readonly ZipRecord[]) {
  let pop = 0;
  let land = 0;
  const counties = new Set<string>();
  for (const r of inView) {
    pop += r.pop ?? 0;
    land += r.landSqMi ?? 0;
    counties.add(r.countyFips);
  }
  return { pop, land, counties: counties.size };
}

/** ZIP map stats: the picked ZIP (ZIP · city | county | population | land), else the ZIPs in view. */
export function ZipStats({ record: z, inView, acsLabel }: Props) {
  const sums = useMemo(() => inViewTotals(inView), [inView]);
  const any = inView.length > 0;
  let items: Stat[];
  if (z) {
    items = [
      { label: "ZIP code", value: `${z.zip} · ${z.city}`, text: true },
      { label: "County", value: `${z.county}, ${z.state}`, text: true },
      {
        label: "Population",
        value: z.pop === null ? null : formatCount(z.pop),
        note: `${acsLabel} estimate`,
      },
      {
        label: "Land area",
        value: z.landSqMi === null ? null : formatDecimal(z.landSqMi),
        note: "sq mi",
      },
    ];
  } else {
    items = [
      { label: "ZIPs in view", value: formatCount(inView.length) },
      {
        label: "Counties",
        value: formatCount(sums.counties),
      },
      {
        label: "Population",
        value: any ? formatPopulation(sums.pop) : null,
        note: `${acsLabel} estimate`,
      },
      {
        label: "Land area",
        value: any ? formatCount(Math.round(sums.land)) : null,
        note: "sq mi",
      },
    ];
  }
  return <StatsBar items={items} label="ZIP code figures" />;
}
