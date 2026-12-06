import {
  formatCount,
  formatDecimal,
  formatPopulation,
} from "@/lib/search/totals";
import type { LocationSummary } from "@/lib/us/location-faq";

/** "Harris County and Fort Bend County" / "Harris, Dallas, El Paso and 251 more". */
function countyList(s: LocationSummary): string {
  const g = s.groups;
  const names = g.slice(0, 3).map((x) => x.label);
  if (g.length > 3)
    return `${names.join(", ")} and ${formatCount(g.length - 3)} more`;
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const Zip = ({ z }: { z: string }) => <span className="zip">{z}</span>;

/** The answer box: the page's key numbers in one paragraph (static HTML). */
export function AnswerBox({ s }: { s: LocationSummary }) {
  const top = s.groups[0];
  return (
    <div className="answer" data-answer="">
      <p>
        {s.place} has <b>{`${formatCount(s.zips)} ZIP codes`}</b>
        {s.boroughs ? " in its five boroughs" : ""}: {formatCount(s.area)} area
        ZIPs and {formatCount(s.po)} PO Box or unique ZIPs. They run from{" "}
        <Zip z={s.range[0]} /> to <Zip z={s.range[1]} /> and lie in{" "}
        {formatCount(s.groups.length)}{" "}
        {s.boroughs
          ? "boroughs"
          : s.groups.length === 1
            ? "county"
            : "counties"}{" "}
        ({countyList(s)})
        {s.kind === "state" && top
          ? `; ${top.label} has the most (${formatCount(top.zips.length)})`
          : ""}
        . The largest by land is <Zip z={s.largest.zip} /> (
        {s.kind === "state" ? `${s.largest.place}, ` : ""}
        {formatDecimal(s.largest.value)} sq mi); the most people live in{" "}
        <Zip z={s.mostPeople.zip} /> (
        {s.kind === "state" ? `${s.mostPeople.place}, ` : ""}
        {formatCount(s.mostPeople.value)}).
        {s.downtown ? (
          <>
            {" "}
            Downtown ZIP: <Zip z={s.downtown.zip} />.
          </>
        ) : null}
      </p>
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
    ["Largest ZIP", s.largest.zip, `${formatDecimal(s.largest.value)} sq mi`],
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
