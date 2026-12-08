import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { formatCount, formatDecimal, plural } from "@/lib/search/totals";
import type { PlaceLink } from "@/lib/us/location-page";
import { TOP_PLACES } from "@/lib/us/location-page";

/** State page: its city pages first, then every place name with its ZIP count. */
export function PlacesSection({
  name,
  cityPages,
  places,
}: {
  name: string;
  cityPages: readonly { name: string; href: string }[];
  places: readonly PlaceLink[];
}) {
  const top = places.slice(0, TOP_PLACES);
  return (
    <section className="sec" aria-labelledby="places-title">
      <span className="eyebrow">Cities</span>
      <h2 id="places-title">{name} cities and their ZIP codes</h2>
      {cityPages.length ? (
        <>
          <p className="sec-intro">
            {name} cities with their own ZIP code page:
          </p>
          <ul className="cities">
            {cityPages.map((c) => (
              <li key={c.href}>
                <Link prefetch={false} href={c.href}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="sec-intro">
        Place names of {name} ZIP codes (GeoNames), by number of ZIP codes. Each
        card opens the place on the ZIP code map.
      </p>
      <ul className="places">
        {top.map((p) => (
          <li key={p.name}>
            <a className="card" href={p.href}>
              {p.name}
              <span>{plural(p.zips, "ZIP")}</span>
            </a>
          </li>
        ))}
      </ul>
      {places.length > TOP_PLACES ? (
        // Folded; the names stay in the HTML (plain text: small, and the ZIP
        // code map's search finds each of them).
        <details className="all-places" data-all-places="">
          <summary>{`Show all ${formatCount(places.length)} places`}</summary>
          <p className="place-text">
            {places
              .slice(TOP_PLACES)
              .map((p) => `${p.name} (${formatCount(p.zips)})`)
              .join(" · ")}
          </p>
        </details>
      ) : null}
    </section>
  );
}

/** City page: the nearest places of the same state, with distance and ZIP count. */
export function NearbySection({
  name,
  centerLabel,
  places,
}: {
  name: string;
  centerLabel: string;
  places: readonly PlaceLink[];
}) {
  if (!places.length) return null;
  return (
    <section className="sec" aria-labelledby="near-title">
      <span className="eyebrow">Nearby</span>
      <h2 id="near-title">Cities near {name}</h2>
      <p className="sec-intro">
        Straight-line distance from {centerLabel} to the middle of each place’s
        ZIP codes.
      </p>
      <ul className="places">
        {places.map((p) => (
          <li key={p.name}>
            <a className="card" href={p.href}>
              {p.name}
              <span>
                {p.miles === undefined
                  ? ""
                  : `${formatDecimal(p.miles, 0)} mi · `}
                {plural(p.zips, "ZIP")}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Data updated {month} · Data sources" at the end of a location page. */
export function UpdatedLine({
  updated,
  rule,
}: {
  updated: string;
  rule: string | null;
}) {
  return (
    <div className="updated">
      {/* Credits rule (SR 2026-12-07): the date and a link, sources only on /data-sources/. */}
      <p>
        <Icon name="updated" size={16} />
        Data updated {updated} ·{" "}
        <Link prefetch={false} href="/data-sources/">
          Data sources
        </Link>
      </p>
      {rule ? (
        <p className="updated-rule">Which ZIP codes count: {rule}.</p>
      ) : null}
    </div>
  );
}
