import { Icon } from "@/components/Icon";
import { MAX_CENTERS, MAX_RINGS } from "@/lib/site";
import { formatCount } from "@/lib/totals";

type Props = { zipCount: number };

/** Home hero: badge, the page's H1, lead text and 4 checks. */
export function HomeHero({ zipCount }: Props) {
  const checks = [
    <>
      <b>{formatCount(zipCount)}</b> US ZIP codes
    </>,
    <>
      Leading zeros kept in <b>.xlsx</b>
    </>,
    <>
      Own tab for <b>PO Box &amp; unique</b> ZIPs
    </>,
    <>
      Data: <b>US Census, HUD &amp; GeoNames</b>
    </>,
  ];
  return (
    <section className="hero">
      <div>
        <span className="badge">Free · No signup · Works in your browser</span>
        <h1>
          Every ZIP code inside any radius, <em>mapped in one click.</em>
        </h1>
        <p className="lead">
          Draw up to {MAX_RINGS} rings, add up to {MAX_CENTERS} center points,
          or paste a list of ZIP codes. See the city, county, population and
          distance for each ZIP, then export to Excel, CSV, KML or GeoJSON.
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
