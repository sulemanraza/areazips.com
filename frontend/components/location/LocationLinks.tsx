import Link from "next/link";
import { formatDecimal, plural } from "@/lib/search/totals";
import type { CityPageLink } from "@/lib/us/city-links";
import type { State } from "@/lib/us/locations";
import { statePath } from "@/lib/us/locations";

/** City page: "What stands out" – data-driven sentences (lib/us/city-notes.ts). */
export function NotesSection({
  name,
  notes,
}: {
  name: string;
  notes: readonly string[];
}) {
  if (!notes.length) return null;
  return (
    <section className="sec" aria-labelledby="notes-title">
      <span className="eyebrow">At a glance</span>
      <h2 id="notes-title">What stands out in {name} ZIP codes</h2>
      <ul className="notes-list">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  );
}

/** City page: other launch city pages, same state first, nearest first. */
export function MoreCitiesSection({
  cities,
}: {
  cities: readonly CityPageLink[];
}) {
  if (!cities.length) return null;
  return (
    <section className="sec" aria-labelledby="more-cities-title">
      <span className="eyebrow">City pages</span>
      <h2 id="more-cities-title">More city ZIP code pages</h2>
      <ul className="places city-cards">
        {cities.map((c) => (
          <li key={c.href}>
            {/* Line 1: the city; line 2: "ZIP codes" + miles and count. */}
            <Link prefetch={false} className="card" href={c.href}>
              <b className="city-name">{c.name}</b>
              <span className="city-zips">ZIP codes</span>
              <span>
                {c.miles === undefined
                  ? ""
                  : `${formatDecimal(c.miles, 0)} mi · `}
                {plural(c.zips, "ZIP")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** State page: one line with the other states that have a page. */
export function OtherStatesLine({ states }: { states: readonly State[] }) {
  if (!states.length) return null;
  return (
    <p className="other-states">
      Other states:{" "}
      {states.map((s, i) => (
        <span key={s.code}>
          <Link prefetch={false} href={statePath(s.code)}>
            {s.name} ZIP codes
          </Link>
          {i < states.length - 1 ? " · " : ""}
        </span>
      ))}
    </p>
  );
}
