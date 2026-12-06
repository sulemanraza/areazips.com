import { StatsBar } from "@/components/ui/StatsBar";
import {
  formatCount,
  formatPopulation,
  type Totals,
} from "@/lib/search/totals";

type Props = {
  totals: Totals;
  /** e.g. "ACS 5-year 2020–2024" (from data/{country}/sources.json). */
  acsLabel: string;
};

/** The five totals above the map. Population is labelled with its source. */
export function ResultTotals({ totals, acsLabel }: Props) {
  const missing = totals.populationMissing;
  return (
    <StatsBar
      label="Search totals"
      items={[
        { label: "ZIP codes", value: formatCount(totals.zips) },
        { label: "Cities", value: formatCount(totals.cities) },
        { label: "Counties", value: formatCount(totals.counties) },
        { label: "States", value: totals.states },
        {
          label: "Population",
          value: formatPopulation(totals.population),
          note: `ZCTA population estimate, ${acsLabel}${
            missing
              ? ` (${missing} ZIP${missing > 1 ? "s" : ""} without estimate)`
              : ""
          }`,
        },
      ]}
    />
  );
}
