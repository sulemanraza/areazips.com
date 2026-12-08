import Link from "next/link";
import { stateInfo } from "@/lib/data/build-data";
import { formatCount } from "@/lib/search/totals";
import { getLaunchStates, stateAbbr, statePath } from "@/lib/us/locations";

/** Cards of the states with a page (ZIP counts from the data): ZIP code map + hub. */
export function StateCards() {
  return (
    <div className="state-cards">
      {getLaunchStates().map((s) => {
        const info = stateInfo(s.code);
        return (
          <Link
            prefetch={false}
            className="card"
            href={statePath(s.code)}
            key={s.code}
            data-state={s.code}
          >
            <em>{stateAbbr(s.code)}</em>
            <b>{s.name}</b>
            <span>
              {info ? `${formatCount(info.zips)} ZIP codes · ` : ""}map and full
              list
            </span>
          </Link>
        );
      })}
    </div>
  );
}
