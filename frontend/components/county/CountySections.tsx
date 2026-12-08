import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { CountyCard } from "@/lib/data/build-examples";
import { formatCount } from "@/lib/search/totals";
import { countyLink } from "@/lib/search/tool-links";
import { statePath } from "@/lib/us/locations";
import { WHY_SPLIT } from "./content";

/** Hero: badge, H1, lead and four checks. */
export function CountyHero({
  bulkLimit,
  dataLine,
}: {
  bulkLimit: string;
  /** Data source + date line (DataLine) under the lead. */
  dataLine?: ReactNode;
}) {
  const checks = [
    <>
      County, <b>FIPS code</b> and state
    </>,
    <>
      <b>Split ZIPs</b> with the share in each county
    </>,
    <>
      <b>Bulk</b>: up to {bulkLimit} ZIP codes
    </>,
    <>
      Download as <b>Excel</b> or CSV
    </>,
  ];
  return (
    <section className="hero hero-sm">
      <div>
        <span className="badge">Free · Single or bulk · With county share</span>
        <h1>
          County by ZIP code: <em>find the county for any ZIP</em>
        </h1>
        <p className="lead">
          A free ZIP code to county lookup: type a ZIP code to see its county,
          county FIPS code and state. When a ZIP crosses a county line, we show
          how much of it is in each county. Paste a list to look up many ZIP
          codes at once.
        </p>
        {dataLine}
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

/** "ZIP codes by county": one card per launch state, built at build time. */
export function CountyCards({
  cards,
}: {
  cards: readonly (CountyCard & { state: string })[];
}) {
  return (
    <section className="sec" aria-labelledby="bycounty-title">
      <span className="eyebrow">By county</span>
      <h2 id="bycounty-title">ZIP codes by county</h2>
      <p className="sec-intro">
        ZIP codes with addresses in five large counties. A star (*) marks a ZIP
        that is only partly in that county.
      </p>
      <div className="bycounty">
        {cards.map((c) => (
          <div className="card" key={c.fips} data-fips={c.fips}>
            <h3>
              {c.name} <span>{formatCount(c.total)}</span>
            </h3>
            <p>
              FIPS {c.fips} · {c.stateName}
            </p>
            <ul className="ziplist" aria-label={`ZIP codes in ${c.name}`}>
              {c.zips.map((z) => (
                <li key={z.zip}>
                  {/* Plain link: a full load, so the tool reads ?zip= on start. */}
                  <a href={`${countyLink(z.zip)}#county-tool`}>
                    {z.zip}
                    {z.partial ? "*" : ""}
                  </a>
                </li>
              ))}
            </ul>
            {c.total > c.zips.length ? (
              <p className="more-zips">
                and {formatCount(c.total - c.zips.length)} more –{" "}
                <Link href={statePath(c.state)}>
                  all {c.stateName} ZIP codes
                </Link>
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

/** "Why some ZIP codes have more than one county": three cards. */
export function WhySplit() {
  return (
    <section className="sec" aria-labelledby="why-title">
      <span className="eyebrow">Good to know</span>
      <h2 id="why-title">Why some ZIP codes have more than one county</h2>
      <div className="feats">
        {WHY_SPLIT.map((f) => (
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
