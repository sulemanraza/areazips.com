import Link from "next/link";
import { formatCount } from "@/lib/search/totals";
import { countyLink } from "@/lib/search/tool-links";
import {
  COUNTY_CARD_MAX_ZIPS,
  STATE_CARD_ZIPS,
  STATE_COUNTY_CARDS,
} from "@/lib/site";
import type { CountyGroup } from "@/lib/us/location-facts";

/** Cards and ZIP chips per card: all counties of a city, the biggest of a state. */
export const CARD_LIMITS = {
  city: { cards: Infinity, zips: COUNTY_CARD_MAX_ZIPS },
  state: { cards: STATE_COUNTY_CARDS, zips: STATE_CARD_ZIPS },
} as const;

/** One county (or borough) card with its ZIP chips. */
function CountyCard({ g, maxZips }: { g: CountyGroup; maxZips: number }) {
  return (
    <div className="card" data-fips={g.fips}>
      <h3>
        {g.label} <span>{formatCount(g.zips.length)}</span>
      </h3>
      <p>
        FIPS {g.fips} · {formatCount(g.population)} people (ACS est.)
      </p>
      {g.zips[0] ? (
        <p className="card-link">
          <Link prefetch={false} href={countyLink(g.zips[0])}>
            {g.label} in the county lookup →
          </Link>
        </p>
      ) : null}
      <ul className="ziplist" aria-label={`ZIP codes in ${g.label}`}>
        {g.zips.slice(0, maxZips).map((zip) => (
          <li key={zip}>
            <a href={`#zip=${zip}`}>{zip}</a>
          </li>
        ))}
      </ul>
      {g.zips.length > maxZips ? (
        <p className="more-zips">
          and {formatCount(g.zips.length - maxZips)} more –{" "}
          <a href={`#c=${g.fips}`}>
            show all {formatCount(g.zips.length)} in the list
          </a>
        </p>
      ) : null}
    </div>
  );
}

/**
 * "ZIP codes by county" (boroughs for New York City): ZIP chips pick the ZIP
 * in the tool (#zip=…); "show all" sets the county filter (#c=…). A state's
 * smaller counties are one line each (the list has their ZIPs).
 */
export function CountyCards({
  name,
  groups,
  boroughs,
  limits,
}: {
  name: string;
  groups: readonly CountyGroup[];
  boroughs: boolean;
  limits: { cards: number; zips: number };
}) {
  const unit = boroughs ? "borough" : "county";
  const rest = groups.length > limits.cards;
  return (
    <section className="sec" aria-labelledby="bycounty-title">
      <span className="eyebrow">By {unit}</span>
      <h2 id="bycounty-title">
        {name} ZIP codes by {unit}
      </h2>
      <div className="bycounty">
        {groups.slice(0, limits.cards).map((g) => (
          <CountyCard key={g.fips} g={g} maxZips={limits.zips} />
        ))}
      </div>
      {rest ? (
        // Folded (the page stays short); the list is in the HTML all the same.
        <details className="all-places" data-all-counties="">
          <summary>{`Show all ${formatCount(groups.length)} counties`}</summary>
          <ul className="place-list">
            {groups.map((g) => (
              <li key={g.fips}>
                <a href={`#c=${g.fips}`}>{g.label}</a>{" "}
                <span>{formatCount(g.zips.length)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
