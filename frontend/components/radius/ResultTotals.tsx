import { formatPopulation, type Totals } from "@/lib/totals";

type Props = {
  totals: Totals;
  /** e.g. "ACS 5-year 2020–2024" (from data/sources.json). */
  acsLabel: string;
};

/** The five totals above the map. Population is labelled with its source. */
export function ResultTotals({ totals, acsLabel }: Props) {
  const missing = totals.populationMissing;
  return (
    <dl className="totals">
      <div>
        <dt>ZIP codes</dt>
        <dd>{totals.zips.toLocaleString("en-US")}</dd>
      </div>
      <div>
        <dt>Cities</dt>
        <dd>{totals.cities.toLocaleString("en-US")}</dd>
      </div>
      <div>
        <dt>Counties</dt>
        <dd>{totals.counties.toLocaleString("en-US")}</dd>
      </div>
      <div>
        <dt>States</dt>
        <dd>{totals.states}</dd>
      </div>
      <div>
        <dt>Population</dt>
        <dd>
          {formatPopulation(totals.population)}
          <small>
            ZCTA population estimate, {acsLabel}
            {missing
              ? ` (${missing} ZIP${missing > 1 ? "s" : ""} without estimate)`
              : ""}
          </small>
        </dd>
      </div>
    </dl>
  );
}
