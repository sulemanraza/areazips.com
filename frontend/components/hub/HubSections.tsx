import Link from "next/link";
import type { StateInfo } from "@/lib/data/loaders";
import { formatCount, plural } from "@/lib/search/totals";
import { hasStatePage, statePath, stateAbbr } from "@/lib/us/locations";
import { stateTileCells } from "@/lib/us/state-tiles";

/**
 * US tile map: states with a page are links, the others "coming soon"
 * (not links, hidden from screen readers: the state list says the same).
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
              <Link
                prefetch={false}
                key={code}
                className="t live"
                href={statePath(code)}
              >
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

/**
 * States with a page first (links + ZIP counts + their total), then the other
 * states as plain text ("coming soon"). Every state carries data-state.
 * `liveZips`: the live states' ZIP total (the hub lead shows the same number).
 */
export function StateList({
  states,
  liveZips,
}: {
  states: readonly StateInfo[];
  liveZips: number;
}) {
  const sorted = [...states].sort((a, b) => a.name.localeCompare(b.name));
  const live = sorted.filter((s) => hasStatePage(s.code));
  const soon = sorted.filter((s) => !hasStatePage(s.code));
  return (
    <section className="sec" aria-labelledby="az-title">
      <span className="eyebrow">States</span>
      <h2 id="az-title">ZIP code lists by state</h2>
      <p className="sec-intro">
        {`Ready now: ${plural(live.length, "state")} with ${formatCount(liveZips)} ZIP codes in all.`}
      </p>
      <ul className="statelist">
        {live.map((s) => (
          <li key={s.code} data-state={s.code}>
            <Link prefetch={false} href={statePath(s.code)}>
              {s.name}
            </Link>
            <span className="mono subtle">{formatCount(s.zips)} ZIPs</span>
          </li>
        ))}
      </ul>
      {soon.length ? (
        <p className="soon-list">
          <b>Coming soon:</b>{" "}
          {soon.map((s, i) => (
            <span key={s.code} data-state={s.code}>
              {s.name}
              {i < soon.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
}
