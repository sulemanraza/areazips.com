import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { MAX_CENTERS, MAX_RINGS, NEAR_ME_DEFAULT_MILES } from "@/lib/site";
import { formatCount } from "@/lib/search/totals";
import { NearMeButton } from "./NearMeButton";

type Props = { zipCount: number };

/** Home hero: badge, the page's H1, lead text, "ZIP codes near me" button and 4 checks. */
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
      Data: <b>US Census, HUD &amp; GeoNames</b> ·{" "}
      <Link href="/about/">About AreaZips</Link>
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
          AreaZips finds every US ZIP code within a radius of any ZIP code, city
          or point – {formatCount(zipCount)} ZIP codes in the 50 states and DC,
          on Census 2020 shapes, free and in your browser. Draw up to{" "}
          {MAX_RINGS} rings, add up to {MAX_CENTERS} center points, or paste a
          list of ZIP codes. See the city, county, population and distance for
          each ZIP, then export to Excel, CSV, KML or GeoJSON.
        </p>
        <div className="hero-near">
          <NearMeButton
            miles={NEAR_ME_DEFAULT_MILES}
            className="btn btn-brand hero-near-btn"
          >
            <Icon name="my-location" size={20} />
            ZIP codes near me
          </NearMeButton>
          <p className="hero-near-note">Your location stays in your browser.</p>
        </div>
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
