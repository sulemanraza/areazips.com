import Link from "next/link";
import type { StateInfo } from "@/lib/data/loaders";
import { formatCount } from "@/lib/search/totals";
import { hasStatePage, statePath, stateAbbr } from "@/lib/us/locations";
import { stateTileCells } from "@/lib/us/state-tiles";

/**
 * US tile map: states with a page are links, the others "coming soon"
 * (not links, hidden from screen readers: the A–Z list says the same).
 */
export function StateTiles({ states }: { states: readonly StateInfo[] }) {
  const name = new Map(states.map((s) => [s.code, s.name]));
  return (
    <section aria-labelledby="tiles-title">
      <h2 id="tiles-title" className="sr-only">
        Map of US states
      </h2>
      <div className="card tiles-card">
        <div className="tiles">
          {stateTileCells().map((code, i) => {
            if (!code) return <span key={i} aria-hidden="true" />;
            const label = name.get(code) ?? stateAbbr(code);
            return hasStatePage(code) ? (
              <Link key={code} className="t live" href={statePath(code)}>
                {stateAbbr(code)}
                <small>{label}</small>
                <span className="sr-only"> ZIP codes</span>
              </Link>
            ) : (
              <span
                key={code}
                className="t"
                title={`${label} – coming soon`}
                aria-hidden="true"
              >
                {stateAbbr(code)}
              </span>
            );
          })}
        </div>
        <p className="key2">
          <span>
            <i className="key-live" aria-hidden="true" />
            Ready – click to open
          </span>
          <span>
            <i aria-hidden="true" />
            Coming soon
          </span>
        </p>
      </div>
    </section>
  );
}

/** Every state A–Z with its ZIP count; live states link to their page. */
export function StateList({ states }: { states: readonly StateInfo[] }) {
  const sorted = [...states].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="sec" aria-labelledby="az-title">
      <span className="eyebrow">All states</span>
      <h2 id="az-title">US states A–Z</h2>
      <ul className="statelist">
        {sorted.map((s) => {
          const live = hasStatePage(s.code);
          return (
            <li key={s.code} data-state={s.code}>
              {live ? (
                <Link href={statePath(s.code)}>{s.name}</Link>
              ) : (
                <span>{s.name}</span>
              )}
              <span className={live ? "mono subtle" : "soon"}>
                {live ? `${formatCount(s.zips)} ZIPs` : "coming soon"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
