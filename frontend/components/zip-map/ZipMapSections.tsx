import Link from "next/link";
import { CityPills } from "@/components/ui/CityPills";
import { Icon } from "@/components/ui/Icon";
import { stateInfo } from "@/lib/data/build-data";
import { formatCount } from "@/lib/search/totals";
import { getLaunchStates, stateAbbr, statePath } from "@/lib/us/locations";
import { HOW_TO_READ } from "./content";

/** Hero: badge, the page's H1, lead (with the ZIP counts) and four checks. */
export function MapHero({ area, po }: { area: number; po: number }) {
  const checks = [
    <>
      ZIP areas from <b>Census 2020</b>
    </>,
    <>
      Color by <b>population, land area</b> or county
    </>,
    <>
      <b>Neighboring ZIPs</b> for every ZIP area
    </>,
    <>
      Download the <b>ZIPs in view</b> as Excel
    </>,
  ];
  return (
    <section className="hero hero-sm">
      <div>
        <span className="badge">Free · No signup · Every US ZIP code</span>
        <h1>
          US ZIP code map: <em>search and explore ZIP code boundaries</em>
        </h1>
        <p className="lead">
          Every US ZIP code on one free map: {formatCount(area)} ZIP code areas
          (Census 2020 ZCTAs) and {formatCount(po)} PO Box and unique ZIPs. A
          ZIP code map of the USA and a ZIP code boundary map in one: find any
          ZIP code, city or county, click a ZIP to see its city, county, land
          area and ZIP code population, color the map by population, and
          download the ZIP codes you are looking at.
        </p>
      </div>
      <div className="hero-meta">
        <ul className="checks">
          {checks.map((c, i) => (
            <li key={i}>
              <Icon name="check" size={17} />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** "How to read the map": three cards. */
export function HowToRead() {
  return (
    <section className="sec" aria-labelledby="read-title">
      <span className="eyebrow">How to read the map</span>
      <h2 id="read-title">What the shapes and colors mean</h2>
      <div className="feats">
        {HOW_TO_READ.map((f) => (
          <div className="card feat" key={f.title}>
            <span className="tile">
              <Icon name={f.icon} />
            </span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Five launch state cards (ZIP counts from the data) and the city pills. */
export function StateMaps() {
  return (
    <section className="sec" aria-labelledby="states-title">
      <span className="eyebrow">By state</span>
      <h2 id="states-title">ZIP code maps by state</h2>
      <div className="state-cards">
        {getLaunchStates().map((s) => {
          const info = stateInfo(s.code);
          return (
            <Link className="card" href={statePath(s.code)} key={s.code}>
              <em>{stateAbbr(s.code)}</em>
              <b>{s.name}</b>
              <span>
                {info ? `${formatCount(info.zips)} ZIP codes · ` : ""}map and
                full list
              </span>
            </Link>
          );
        })}
      </div>
      <p className="all-states">
        <Link href="/zip-codes/">All states →</Link>
      </p>
      <CityPills title="ZIP code maps of big cities" />
    </section>
  );
}
