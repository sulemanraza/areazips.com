import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import type { LocTotals } from "@/lib/search/location-list";
import { formatCount, formatPopulation } from "@/lib/search/totals";

type Props = {
  kind: "state" | "city";
  totals: LocTotals;
  /** The list is filtered: "610 of 2,600". */
  filtered: boolean;
  /** All ZIPs of the page. */
  total: number;
  acsLabel: string;
  downtownZip: string | null;
};

/**
 * State: ZIPs | area / PO | counties | population | land.
 * City: ZIPs | area / PO | counties | population | downtown ZIP.
 * Figures of the CURRENT LIST (they follow search, type and county), not
 * of the whole page – the fact cards above the tool keep those.
 */
export function LocationStats({ kind, totals: t, filtered, ...p }: Props) {
  const items: Stat[] = [
    {
      label: "In this list",
      value: formatCount(t.zips),
      unit: filtered ? `of ${formatCount(p.total)}` : "ZIPs",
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
  return (
    <StatsBar items={items} label="Figures of the ZIP codes in this list" />
  );
}
