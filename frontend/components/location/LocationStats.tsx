import { StatsBar, type Stat } from "@/components/ui/StatsBar";
import type { LocTotals } from "@/lib/search/location-list";
import { formatCount, formatPopulation } from "@/lib/search/totals";

type Props = {
  kind: "state" | "city";
  /** null: still loading the full list (the figures follow once it is here). */
  totals: LocTotals | null;
  /** The list is filtered: "610 of 2,600". */
  filtered: boolean;
  /** All ZIPs of the page. */
  total: number;
  acsLabel: string;
  downtownZip: string | null;
  /** New York City: the counties are boroughs ("Boroughs" figure). */
  boroughs: boolean;
};

/**
 * State: ZIPs | area / PO | counties | population | land.
 * City: ZIPs | area / PO | counties | population | downtown ZIP.
 * Figures of the CURRENT LIST (they follow search, type and county), not
 * of the whole page – the fact cards above the tool keep those.
 */
export function LocationStats({ kind, totals, filtered, ...p }: Props) {
  const items = figures(kind, totals, filtered, p);
  return (
    <div
      aria-busy={totals ? undefined : true}
      data-loading={totals ? undefined : ""}
    >
      <StatsBar items={items} label="Figures of the ZIP codes in this list" />
    </div>
  );
}

/** "Loading…" in place of a figure that is not known yet. */
const LOADING = "Loading…";

function figures(
  kind: Props["kind"],
  t: LocTotals | null,
  filtered: boolean,
  p: Pick<Props, "total" | "acsLabel" | "downtownZip" | "boroughs">,
): Stat[] {
  const num = (f: (t: LocTotals) => string) => (t ? f(t) : LOADING);
  return [
    {
      label: "In this list",
      value: num((t) => formatCount(t.zips)),
      unit: t ? (filtered ? `of ${formatCount(p.total)}` : "ZIPs") : undefined,
      text: !t,
    },
    {
      label: "Area / PO Box",
      value: num((t) => `${formatCount(t.area)} / ${formatCount(t.po)}`),
      text: !t,
    },
    {
      label: p.boroughs ? "Boroughs" : "Counties",
      value: num((t) => formatCount(t.counties)),
      text: !t,
    },
    {
      label: "Population",
      value: num((t) => formatPopulation(t.population)),
      text: !t,
      note: `${p.acsLabel} ZCTA estimate, sum of the area ZIPs`,
    },
    kind === "state"
      ? {
          label: "Land area",
          value: num((t) => formatCount(Math.round(t.landSqMi))),
          unit: t ? "sq mi" : undefined,
          text: !t,
        }
      : {
          label: "Downtown ZIP",
          value: p.downtownZip,
          note: "Area ZIP with residents closest to the city center",
        },
  ];
}
