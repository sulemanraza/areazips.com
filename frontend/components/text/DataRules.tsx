import type { DataRules as Rules } from "@/lib/data/build-data";
import { andList } from "@/lib/search/totals";

/** "41.8819, −87.6278" (true minus sign). */
const latLng = (lat: number, lng: number) =>
  `${lat}, ${lng}`.replaceAll("-", "−");

/** A data text as a sentence: capital first letter, final period. */
function sentence(text: string): string {
  const t = text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/**
 * The rules behind the pages, in plain words. Rule texts come from the
 * pipeline (sources.json "rules"), so page and data never disagree.
 */
export function DataRules({
  rules,
  ctNote,
}: {
  rules: Rules;
  ctNote?: string;
}) {
  const nyc = rules.city_exceptions["new-york"];
  const chicago = rules.city_center_overrides["chicago"];
  return (
    <dl className="rules">
      <div>
        <dt>Which ZIP codes belong to a city</dt>
        <dd>
          {sentence(rules.city_default)} A city page with fewer than 5 ZIP codes
          or missing facts is kept out of search results.
        </dd>
      </div>
      {nyc ? (
        <div>
          <dt>New York City = its five boroughs</dt>
          <dd>
            {nyc.rule}: {andList(Object.values(nyc.counties))}.
          </dd>
        </div>
      ) : null}
      <div>
        <dt>City center</dt>
        <dd>
          {sentence(rules.city_center)}
          {chicago ? (
            <>
              {" "}
              Chicago uses State &amp; Madison (
              {latLng(chicago.lat, chicago.lng)}), the zero point of the city’s
              street numbers downtown, because the GeoNames point lies in
              Pilsen, about 3 miles from the Loop.
            </>
          ) : null}
        </dd>
      </div>
      <div>
        <dt>ZIP location (the point we measure from)</dt>
        <dd>{sentence(rules.zip_location)}</dd>
      </div>
      <div>
        <dt>Area ZIP or PO Box / unique ZIP</dt>
        <dd>{sentence(rules.zip_type)}</dd>
      </div>
      <div>
        <dt>Main county of a ZIP</dt>
        <dd>{sentence(rules.primary_county)}</dd>
      </div>
      <div>
        <dt>Downtown ZIP</dt>
        <dd>{sentence(rules.downtown_zip)}</dd>
      </div>
      <div>
        <dt>“Miles from” on state pages</dt>
        <dd>{sentence(rules.state_biggest_city)}</dd>
      </div>
      {ctNote ? (
        <div>
          <dt>Connecticut</dt>
          <dd>{sentence(ctNote.replace(/^Connecticut:\s*/, ""))}</dd>
        </div>
      ) : null}
    </dl>
  );
}
