import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import type { LocTotals } from "@/lib/search/location-list";
import { formatCount, formatPopulation } from "@/lib/search/totals";

type Props = {
  kind: "state" | "city";
  totals: LocTotals;
  /** The list is filtered: the figures are for the shown ZIPs. */
  filtered: boolean;
  acsLabel: string;
  downtownZip: string | null;
};

/**
 * State: ZIPs | area / PO | counties | population | land.
 * City: ZIPs | area / PO | counties | population | downtown ZIP.
 * The figures follow the list filters.
 */
export function LocationStats({ kind, totals: t, filtered, ...p }: Props) {
  const items: Stat[] = [
    {
      label: filtered ? "ZIPs shown" : "ZIP codes",
      value: formatCount(t.zips),
    },
    {
      label: "Area / PO Box",
      value: `${formatCount(t.area)} / ${formatCount(t.po)}`,
    },
    { label: "Counties", value: formatCount(t.counties) },
    {
      label: "Population",
      value: formatPopulation(t.population),
      note: `${p.acsLabel} ZCTA estimate, sum of the area ZIPs`,
    },
    kind === "state"
      ? {
          label: "Land area",
          value: formatCount(Math.round(t.landSqMi)),
          unit: "sq mi",
        }
      : {
          label: "Downtown ZIP",
          value: p.downtownZip,
          note: "Area ZIP with residents closest to the city center",
        },
  ];
  return <StatsBar items={items} label="Figures of the ZIP list" />;
}
