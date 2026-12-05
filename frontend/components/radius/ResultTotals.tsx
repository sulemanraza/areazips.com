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
    <dl className="totals">
      <div>
        <dt>ZIP codes</dt>
        <dd>{formatCount(totals.zips)}</dd>
      </div>
      <div>
        <dt>Cities</dt>
        <dd>{formatCount(totals.cities)}</dd>
      </div>
      <div>
        <dt>Counties</dt>
        <dd>{formatCount(totals.counties)}</dd>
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
