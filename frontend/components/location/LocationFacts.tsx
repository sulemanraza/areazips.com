import {
  andList,
  formatCount,
  formatDecimal,
  formatPopulation,
} from "@/lib/search/totals";
import Link from "next/link";
import type { LocationSummary } from "@/lib/us/location-faq";
import { featuredCityText, type FeaturedCity } from "@/lib/us/location-page";

/** "Harris County and Fort Bend County" / "Harris, Dallas, El Paso and 251 more". */
function countyList(s: LocationSummary): string {
  const names = s.groups.slice(0, 3).map((g) => g.label);
  const more = s.groups.length - 3;
  return more > 0
    ? `${names.join(", ")} and ${formatCount(more)} more`
    : andList(names);
}

const Zip = ({ z }: { z: string }) => <span className="zip">{z}</span>;

/** "New York City (NYC), NY" when the city has a short name. */
const placeWithShort = (s: LocationSummary) =>
  s.short ? s.place.replace(s.name, `${s.name} (${s.short})`) : s.place;

/** The answer box: the page's key numbers in one paragraph (static HTML). */
export function AnswerBox({
  s,
  featured,
}: {
  s: LocationSummary;
  featured?: FeaturedCity | null;
}) {
  const top = s.groups[0];
  return (
    <div className="answer" data-answer="">
      <p>
        {placeWithShort(s)} has <b>{`${formatCount(s.zips)} ZIP codes`}</b>
        {s.boroughs ? " in its five boroughs" : ""}: {formatCount(s.area)} area
        ZIPs and {formatCount(s.po)} PO Box or unique ZIPs.
        {s.range ? (
          <>
            {" "}
            They run from <Zip z={s.range[0]} /> to <Zip z={s.range[1]} /> and
          </>
        ) : (
          " They"
        )}{" "}
        lie in {formatCount(s.groups.length)}{" "}
        {s.boroughs
          ? "boroughs"
          : s.groups.length === 1
            ? "county"
            : "counties"}{" "}
        ({countyList(s)})
        {s.kind === "state" && top
          ? `; ${top.label} has the most (${formatCount(top.zips.length)})`
          : ""}
        .
        {s.largest ? (
          <>
            {" "}
            The largest by land is <Zip z={s.largest.zip} /> (
            {s.kind === "state" ? `${s.largest.place}, ` : ""}
            {formatDecimal(s.largest.value)} sq mi)
            {s.mostPeople ? "; the most people live in " : "."}
          </>
        ) : s.mostPeople ? (
          " The most people live in "
        ) : null}
        {s.mostPeople ? (
          <>
            <Zip z={s.mostPeople.zip} /> (
            {s.kind === "state" ? `${s.mostPeople.place}, ` : ""}
            {formatCount(s.mostPeople.value)}).
          </>
        ) : null}
        {s.downtown ? (
          <>
            {" "}
            Downtown ZIP: <Zip z={s.downtown.zip} />.
          </>
        ) : null}
      </p>
      {featured ? (
        <p className="answer-more">
          <Link href={featured.href}>{featuredCityText(featured)} →</Link>
        </p>
      ) : null}
    </div>
  );
}

/** Six fact cards under the answer box. */
export function FactCards({ s }: { s: LocationSummary }) {
  const facts: [string, string, string][] = [
    ["ZIP codes", formatCount(s.zips), s.boroughs ? "five boroughs" : "total"],
    ["Area ZIPs", formatCount(s.area), "with a map shape"],
    ["PO Box / unique", formatCount(s.po), "points only"],
    s.kind === "state"
      ? [
          "Counties",
          formatCount(s.groups.length),
          `most: ${s.groups[0]?.label ?? "–"}`,
        ]
      : ["Land area", formatCount(Math.round(s.landSqMi)), "sq mi (sum)"],
    s.largest
      ? [
          "Largest ZIP",
          s.largest.zip,
          `${formatDecimal(s.largest.value)} sq mi`,
        ]
      : ["Largest ZIP", "–", "no land data"],
    ["Population", formatPopulation(s.population), "sum of ACS estimates"],
  ];
  return (
    <dl className="facts">
      {facts.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value}
            <small>{note}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}
