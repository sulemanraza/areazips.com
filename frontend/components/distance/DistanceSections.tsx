import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { DistanceExample } from "@/lib/data/build-examples";
import { fromMiles } from "@/lib/search/geo";
import { formatDecimal } from "@/lib/search/totals";
import { distanceLink } from "@/lib/search/tool-links";
import { DISTANCE_USES } from "./content";

/** Hero: badge, H1, lead and four checks. */
export function DistanceHero({
  bulkLimit,
  dataLine,
}: {
  bulkLimit: string;
  /** Data source + date line (DataLine) under the lead. */
  dataLine?: ReactNode;
}) {
  const checks = [
    <>
      Distance in <b>miles and km</b>
    </>,
    <>
      <b>Bulk</b>: paste up to {bulkLimit} lines
    </>,
    <>
      Direction, city and county for <b>both ZIPs</b>
    </>,
    <>
      Download as <b>Excel</b> or CSV
    </>,
  ];
  return (
    <section className="hero hero-sm">
      <div>
        <span className="badge">Free · Single or bulk · Miles and km</span>
        <h1>
          ZIP code distance calculator: <em>miles between two ZIP codes</em>
        </h1>
        <p className="lead">
          Find the distance between ZIP codes: enter two ZIP codes to see the
          straight-line miles and kilometers, the direction, and both places on
          a map. Or paste a list and get every distance at once, ready for
          Excel. This is the distance as the crow flies, not the driving
          distance.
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

/** "Distance from ZIP 77002": nearest ZIPs from the data, built at build time. */
export function DistanceExampleTable({ ex }: { ex: DistanceExample }) {
  const f = ex.from;
  return (
    <section className="sec" aria-labelledby="ex-title">
      <span className="eyebrow">Example</span>
      <h2 id="ex-title">
        Distance from ZIP code {f.zip} ({f.city}, {f.state})
      </h2>
      <p className="sec-intro">
        Straight-line distances from {f.zip} to the {ex.rows.length} nearest ZIP
        codes with people, nearest first.
      </p>
      <div className="card dtable-wrap">
        <table className="dtable">
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">City</th>
              <th scope="col" className="num">
                Miles
              </th>
              <th scope="col" className="num">
                Km
              </th>
              <th scope="col">Direction</th>
            </tr>
          </thead>
          <tbody>
            {ex.rows.map((r) => (
              <tr key={r.to.zip}>
                <td className="zip">{f.zip}</td>
                <td className="zip">
                  {/* Plain link: a full load, so the tool reads ?from=&to= on start. */}
                  <a href={`${distanceLink(f.zip, r.to.zip)}#dist-tool`}>
                    {r.to.zip}
                  </a>
                </td>
                <td>{r.to.city}</td>
                <td className="num">{formatDecimal(r.miles)}</td>
                <td className="num">
                  {formatDecimal(fromMiles(r.miles, "km"))}
                </td>
                <td>{r.direction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** "When a ZIP-to-ZIP distance helps": three cards. */
export function DistanceUses() {
  return (
    <section className="sec" aria-labelledby="uses-title">
      <span className="eyebrow">Uses</span>
      <h2 id="uses-title">When a ZIP-to-ZIP distance helps</h2>
      <div className="feats">
        {DISTANCE_USES.map((f) => (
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
